# AskDoc API mapping

## Current development preview

With `NODE_ENV=development`, `APP_ENV=development` and the existing `SMS_DRIVER=console` setting, AskDoc writes the guest verification code to the backend terminal. The API returns the delivery label `development_log` and timing, while code verification still uses the existing Redis-backed OTP rules. Other environments require the configured SMS provider. Phone numbers and codes are excluded from response payloads containing OTP delivery metadata.

Development preview is enabled by default. The authenticated checkout status returns `{preview:true,available:false,checkout:null}`, and live create, cancel and confirm requests return `409 ASKDOC_PREVIEW`. The app uses a local Razorpay demo with the selected doctor's API-backed fee. The flow ends with a video coming-soon message and creates no payment, appointment or Zoom link. The live contracts below remain available when development preview is explicitly disabled with `ASKDOC_PREVIEW_MODE=false` and providers are configured.

## Existing workflow and implementation plan

The React web page collects contact details, sends guest OTP, tries payment, then lists doctors and creates a consultation. Its registered-phone branch expects a token from the public initiation endpoint. The backend deliberately supplies none. Android uses the existing signed-in patient bearer. Guest bearer tokens are issued only after OTP verification and stay separate from the app session.

The original web checkout uses a hardcoded fee and has a frontend-only payment test switch. Its create-order call sends a null appointment ID, which the payments controller rejects. The old doctor selection endpoint created an accepted appointment and meeting before checking payment. Its Zoom service could return a placeholder meeting.

The approved Android and Expo Web flow selects a doctor first, shows the doctor’s fee, creates a server-priced Razorpay hosted checkout, checks capture, and confirms the consultation. Backend verification owns payment and meeting transitions. The frontend checks availability and polls checkout state using the authenticated session.

## Existing API contracts and gaps

| Method and path | Authentication | Contract and source |
| --- | --- | --- |
| `POST /api/askdoc/init` | Public, auth rate limit | `{name, phone}`. Registered response historically returned `isRegistered` and a name, without a token. Guest response returned `isRegistered:false, message, guestId`. See backend `controllers/askdoc.controller.js`. |
| `POST /api/askdoc/verify-otp` | Public, auth rate limit | `{guestId, otp}` → `{message, token, guest:{_id,name,phone}}`. The guest token lasts 15 minutes, per `utils/generateToken.js`. |
| `POST /api/askdoc/resend-otp` | Public, auth rate limit | `{guestId}`. The prior response contained only `message`. |
| `GET /api/askdoc/doctors/available` | Bearer, patient or verified guest in the new flow | `{doctors:[{_id,name,specialization,experienceYears,consultationFee,averageRating,totalReviews,bio}]}`. Records must be online, verified, and approved. See `controllers/doctor.controller.js`. There are no profile images or qualifications in this response. |
| `POST /api/payments/create-order` | Bearer | Requires an existing `appointmentId`, prices from its doctor, and returns `{order,paymentId}`. See `controllers/payment.controller.js` and `validations/payment.validation.js`. The old web caller sends `appointmentId:null`. |
| `POST /api/payments/verify` | Bearer | `{razorpay_order_id,razorpay_payment_id,razorpay_signature,paymentId}` → `{message}`. The generic verifier does not bind its payment record to an AskDoc consultation or check provider capture. |
| `POST /api/askdoc/select-doctor` | Bearer | Previously took only `{doctorId,symptoms}`. The approved contract requires a paid checkout owned by the caller and bound to that doctor. |

Source paths are relative to `Oeja-Web-Application/backend` unless noted. The legacy browser orchestration is in `frontend/src/pages/AskDoc/AskDocPage.jsx`, `askdoc.constants.js`, and `frontend/src/services/askdoc.service.js`. Express mounts the APIs in `backend/routes/index.js`. The bearer middleware uses `backend/src/modules/auth/access.js` to verify existing patient or guest identities.

## Approved contracts used by Android and Expo Web

The router is in `backend/routes/askdoc.routes.js:13`. Controllers are in `backend/controllers/askdoc.controller.js:34`. All JSON responses have `Cache-Control: no-store`.

| Method and path | Authentication | Request and success response |
| --- | --- | --- |
| `POST /api/askdoc/init` | Public, auth rate limit | `{name, phone}` with a valid Indian mobile. Registered accounts return `{isRegistered:true,message}`. Guests receive `{isRegistered:false,guestId,expiresInMs,resendAfterMs,delivery}` after sending the code. |
| `POST /api/askdoc/verify-otp` | Public, auth rate limit | `{guestId,otp}` with a six-digit string. Returns `{token,expiresInMs,guest:{_id,name,phone}}`. |
| `POST /api/askdoc/resend-otp` | Public, auth rate limit | `{guestId}` → `{expiresInMs,resendAfterMs,delivery}`. Rate limit errors include `Retry-After` and, when available, `retryAfter` in milliseconds. |
| `GET /api/patients/profile` | Existing patient bearer | Existing patient profile. Android reuses `src/features/profile/services/profileService.ts` for name and phone. |
| `GET /api/askdoc/doctors/available` | Existing patient bearer or verified guest bearer | `{doctors:[{_id,name,specialization,experienceYears,consultationFee,averageRating,totalReviews,bio,qualifications}]}`. Fee is in rupees. A doctor must be approved, verified, online, eligible for video and free of an active AskDoc reservation or recent ongoing AskDoc appointment. |
| `GET /api/askdoc/checkout` | Existing patient bearer or verified guest bearer | `{preview,available,checkout}`. Returns the actor’s active checkout or latest completed/closed record. `checkout` is null if no record exists. |
| `GET /api/askdoc/checkout/:id` | Checkout owner | `{preview,available,checkout}`. Reconciles pending provider state. |
| `POST /api/askdoc/checkout` | Existing patient bearer or verified guest bearer | `{doctorId,symptoms?}` → `{checkout}`. The server selects the fee, reserves the actor and doctor, and creates or resumes a Razorpay Payment Link. Client-provided amounts have no effect. |
| `POST /api/askdoc/checkout/:id/cancel` | Checkout owner | Empty body → `{checkout}`. Cancels the unpaid provider link. If the provider captured payment during the cancellation attempt, the record remains paid. |
| `GET /api/askdoc/checkout/callback` | Signed Razorpay browser return | Query keys `razorpay_payment_link_id`, `razorpay_payment_link_reference_id`, `razorpay_payment_link_status`, `razorpay_payment_id` and `razorpay_signature`. Validates the HMAC and reconciles provider capture before showing a plain-text message. The callback URL uses the configured public HTTPS API base. |
| `POST /api/askdoc/select-doctor` | Checkout owner | `{checkoutId,doctorId}` → `{checkout}`. A matching captured payment is required, and the backend creates an appointment only after a real Zoom meeting is available. Repeating the request resumes the same record. |

The checkout object is `{id,doctorId,doctorName,specialty,amount,currency,status,expiresAt,paymentUrl?,appointment?}`. The amount is in integer paise and the currency is `INR`. Payment states are `preparing`, `awaiting_payment`, `paid`, `confirming`, `confirmed`, `expired` and `cancelled`. When confirmed, `appointment` carries `{id,status,meetingLink?,password?}`. The meeting fields are returned to the owner for accepted appointments.

The backend creates hosted Payment Links through the existing Razorpay SDK. It uses the stored link reference, currency, amount and captured payment to verify the transition, including a lookup through the provider’s associated order when needed. The public callback also checks the signature using Razorpay’s documented field order. [Razorpay Payment Link creation](https://razorpay.com/docs/api/payments/payment-links/create-standard/), [Payment Link signature verification](https://github.com/razorpay/razorpay-go/blob/master/documents/paymentVerification.md)

## Source anchors and update mechanisms

- `backend/services/askdocOtp.service.js:3` defines the five-minute OTP lifetime and 30-second resend delay. The store uses separately scoped Redis keys with the existing authentication rate and attempt controls.
- `backend/services/askdocCheckout.service.js:33` checks provider readiness, and line 50 computes availability. The service owns provider verification, price binding, capture checks and reservation recovery.
- `backend/models/AskDocCheckout.js` holds reservations and state. Database indexes enforce one active checkout per actor and doctor, with a unique captured payment ID.
- `backend/services/zoom.service.js` supports strict real-meeting creation for AskDoc. The shared fallback behavior remains available to its other callers.
- `src/features/askdoc/services/askDocService.ts` maps and validates responses. `src/features/askdoc/hooks/useAskDoc.ts` polls doctors every 15 seconds, active checkout every five seconds and accepted appointment status every 15 seconds. Returning to the app refreshes both.
- The existing Socket.io notification call sends the doctor’s account a `notification` event after appointment creation. There is no AskDoc-specific doctor-presence or patient checkout event. The mobile patient workflow updates through polling.

## Current limits

Live SMS requires MSG91 configuration. Hosted checkout requires usable Razorpay credentials, a public HTTPS callback, and Zoom credentials. Razorpay test keys require explicit server opt-in. The separate React web AskDoc page still uses the older checkout contract and needs migration. There is no automatic AskDoc refund or doctor reassignment endpoint. A paid checkout can be retried without a second payment, or support can reconcile it by reference.
