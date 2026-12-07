# AskDoc integration report

## Current development preview

1. Open AskDoc as a guest and request a verification code.
2. Read the newest `[AskDoc development] Verification code:` line in the backend terminal. Enter that code in the app.
3. Select an available doctor with a fee, choose **Try demo checkout**, then pick a method and simulate payment.
4. Download the demo receipt as a PDF or select **Done**. The screen also shows **Video consultations coming soon**. The preview collects no payment details and creates no appointment.

Console delivery requires both backend environments to be development and `SMS_DRIVER=console`. Preview is the development default. The main sign-in and staff verification flows keep their existing configuration. The live integration described below is available after setting `ASKDOC_PREVIEW_MODE=false` and configuring the providers.

## Data stored

Guest verification uses MongoDB `GuestUser` records for name, phone and verification state. OTP challenge data is time-limited in Redis. Under the live integration, MongoDB stores the selected doctor, consultation reason, payment and checkout state, and confirmed appointment in the AskDoc checkout and appointment records. Preview payment and its receipt are generated in the app. The preview does not write symptoms, a payment or an appointment to MongoDB.

## Patient and guest workflow

- Signed-out users can open AskDoc from Welcome or Sign In. Guests enter a name, Indian mobile number and optional reason, then verify the code delivered by the backend. An existing registered number leads to Sign In. Guest OTP does not create an app login or a Patient account.
- Signed-in patients open AskDoc on the dashboard. The screen fetches their existing profile and uses the app bearer for both availability and checkout. Patient phone numbers are masked in the consultation flow.
- Patients select a doctor, then review the API-backed fee and open Razorpay’s hosted page. The checkout shows preparation, pending, verified, expired and cancelled states. Returning to the app refreshes payment status. Unpaid checkouts can be cancelled.
- A captured payment can be used to confirm the video visit. The confirmed view shows the backend reference, doctor, appointment status and available Zoom instructions. The latest consultation remains available when the same patient signs back in or the guest verifies the same number again.
- Clinic slot selection, booking review, checkout and confirmation now share a full-width, selectable address block. If the registered street address is missing, the interface identifies that explicitly.

## Implementation

| Area | Files |
| --- | --- |
| Android and Expo Web workflow | `src/features/askdoc/screens/AskDocScreen.tsx` |
| API and polling | `src/features/askdoc/services/askDocService.ts`, `src/features/askdoc/hooks/useAskDoc.ts`, `src/services/api/apiClient.ts` |
| Entry points | `src/app/navigation/AuthNavigator.tsx`, `src/app/navigation/routes.ts`, `src/features/auth/screens/WelcomeScreen.tsx`, `src/features/registration/screens/account/EmailSignInScreen.tsx`, `src/features/home/screens/HomeScreen.tsx` |
| Clinic address | `src/features/care/components/ClinicAddress.tsx`, `src/features/care/components/AppointmentCheckout.tsx`, `src/features/care/screens/PatientAppointmentsScreen.tsx`, `src/features/home/services/patientDashboardService.ts` |
| Approved backend checkout | `backend/controllers/askdoc.controller.js`, `backend/routes/askdoc.routes.js`, `backend/models/AskDocCheckout.js`, `backend/services/askdocCheckout.service.js` |
| OTP, provider and supporting changes | `backend/services/askdocOtp.service.js`, `backend/models/GuestUser.js`, `backend/services/zoom.service.js`, `backend/models/Appointment.js`, `backend/controllers/payment.controller.js`, `backend/server.js` |

The read-only Android doctor directory and its unavailable-checkout placeholder were replaced. AskDoc now uses server-backed OTP, doctor availability, checkout and consultation state. SMS, Razorpay and Zoom are external provider integrations. The regular Book Appointment payment flow is separate.

## Security and recovery

- Guest bearer tokens stay in screen memory and expire after 15 minutes. Guest requests bypass only the app client’s automatic bearer attachment and refresh, and the backend still verifies the guest bearer on every protected endpoint. Normal app authentication and staff 2FA are unchanged.
- Guest and sign-in OTP use separate Redis keys. Verification consumes a code once. The public registered-phone response contains no account profile or auth token.
- Provider keys stay on the server. Payment references are bound to an actor and doctor before hosted checkout. The backend verifies signature and capture, and checks the captured payment again before meeting creation. Checkout links and meeting URLs are validated against the providers’ HTTPS domains.
- If a confirmation request times out or Zoom fails, use the existing paid checkout. The backend retains its reference and reserves the doctor while it is active. There is no automated refund or reassignment policy for AskDoc. A persistent doctor/provider failure requires support reconciliation by reference.
- The app uses polling and the operating system’s browser handoff, so guests should return to AskDoc after the Razorpay page finishes. The status screen reflects the backend’s appointment states. It has no live Zoom presence or separate guest history list.

## Validation and configuration

- The AskDoc routes were exercised over HTTP with a disposable local MongoDB database, local Redis, the actual bearer middleware and isolated SMS, Razorpay and Zoom fixtures. Coverage included registered-profile recognition, guest OTP issuance, resend cooldown, wrong/expired/replayed OTP, ownership, empty availability, server pricing, captured payment, bad callback signature, duplicate checkout and confirmation, unpaid cancellation, provider failure/retry and meeting retrieval.
- Android and Expo Web JavaScript exports, all 26 existing authentication tests, and mocked appointment and receipt regression checks passed. The repository-wide TypeScript command reports the pre-existing `DoctorSchedulePanel.tsx:29` appointment status mismatch.
- On-device browser handoff and real SMS, payment capture and Zoom were not exercised. The local backend configuration does not have usable AskDoc MSG91/Razorpay settings or the public HTTPS callback base. No external provider was contacted during the fixture tests.
- Configure `SMS_DRIVER=msg91` and the existing MSG91 template variables. Set server-side Razorpay keys, `ASKDOC_PUBLIC_API_BASE_URL` to the reachable HTTPS API root including `/api`, and Zoom account/client credentials. Use `ASKDOC_ALLOW_RAZORPAY_TEST=true` only when intentionally using genuine Razorpay test keys. Configure the existing email transport if doctors should also receive their Zoom host link by email.
- The existing separate React web application’s preselection payment workflow still needs migration to the approved contract. The new Expo Web flow uses the same implementation as Android.

## Manual verification

1. Open AskDoc as a guest and use a designated test mobile number. Check that an invalid code stays on the OTP screen and that resend unlocks after the server’s delay.
2. Sign in with a Patient account and open AskDoc. Confirm that the profile is populated and there is no AskDoc OTP step.
3. Set an approved video-capable test doctor online. Confirm their name, qualifications, availability and actual fee. Repeat with the doctor offline.
4. With provider test configuration enabled, prepare a checkout, finish the hosted payment and return to the app. Verify the payment state, confirm the visit, and check the real Zoom join link with an authorized test doctor.
5. Close checkout before paying, retry after a poor connection, and re-open AskDoc after a restart. Check that the existing checkout is recovered. Cancel an unpaid checkout and check that a second checkout can be created.
6. In regular Book Appointment, pick a clinic doctor and confirm that their complete address is readable both above the available dates and on Review Appointment.
