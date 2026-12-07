# Oeja Rekha (hospital companion) - patient-side API mapping

Scope: Patient role (and family users through `PatientFamilyAccess`). Source of truth is the web backend, read-only:
`/Users/mac/Desktop/Aaditya's space/oeja-web/oeja-web/backend` (abbreviated `BE/` below). Web usage was cross-checked in
`oeja-web/frontend/src/services/rekha.service.js` and `pages/PatientDashboard/Rekha*.jsx` (abbreviated `FE/`).
Every claim carries `file:line` (BE paths are relative to the backend root). Anything not provable from source is marked **unverified**.
Nothing was run against a live server. The only executed code was a local Joi check (see section 2.3 note on unknown keys).

All routes are mounted under `/api` (`BE/server.js:196`, `BE/routes/index.js:74-76`):
`/api/rekha/helpers` (helper app), `/api/hospitals`, `/api/rekha`. Patient family-access routes are `/api/patients/family-access`.
Auth is `Authorization: Bearer <access token>` (`middleware/auth.middleware.js:7-15`). Guest tokens set `req.user = null` and are rejected with 401 by `authorizeRoles` (`middleware/role.middleware.js:4-8`). Staff roles need MFA tokens (`src/modules/auth/access.js:20-23`).

---------------------------------------------------------------------------------------------------

## 1. End-to-end workflow (verified)

### 1.1 Booking creation
1. App calls `POST /api/rekha/bookings` with header `Idempotency-Key` (`routes/rekha.routes.js:86-91, 99`).
2. Controller `createRekhaBooking` (`controllers/rekhaBooking.controller.js:103-351`) picks one of two flows:
   - **Hourly flow** (`isHourly` at `:117-118`): true when `duration === 'hourly'` OR `expectedHours` is a number. The Joi default for `duration` is `'hourly'` (`validations/rekhaBooking.validation.js:46`), so a body that omits `duration` is hourly and must carry `expectedHours`. Code path `:183-253`. Creates the booking directly in `status: 'pending_payment'`, `capacityReservationState: 'held'`, `expiresAt = now + REKHA_BOOKING_HOLD_MS` (`:212, 245-249`). Returns `201 { booking, quote }`.
   - **Package flow** (`duration` in `half_day|full_day`, no `expectedHours`): hospital and slot required; reserves slot inventory with capacity checks (`:255-323`, `services/rekhaSlot.service.js:53-79`). Returns `201 { booking }`.
3. Price is snapshotted at creation and is immutable (`models/RekhaBooking.js:190`, `priceSnapshotSchema` `:29-39`).

### 1.2 The 10-minute hold: verified, with a caveat
- `REKHA_BOOKING_HOLD_MS = 10 * 60 * 1000` (`services/rekhaSlot.service.js:5`). Both flows set `expiresAt = now + 10 min` (`controllers/rekhaBooking.controller.js:212` and `:316`).
- What expires it: `startRekhaBookingExpiryWorker()` is started in `server.js:64`. It runs `processRekhaBookingRecovery` every `REKHA_BOOKING_EXPIRY_INTERVAL_MS` (default 30 s) (`services/rekhaBookingExpiry.service.js:77-82`). A booking with `status: pending_payment`, `capacityReservationState: held`, `expiresAt <= now` becomes `status: 'expired'`, `capacityReservationState: 'releasing'` (`:27-33`), then slot keys are released and the state becomes `released` (`:8-12, 54-57`). Effective hold is 10 min plus up to about 30 s of worker lag.
- Payment is gated on the hold: `isBookingPaymentEligible` requires `pending_payment`, `held`, `expiresAt > now` (`services/rekhaPricing.service.js:344-351`). `createOrder` re-checks it (`services/rekhaPayment.service.js:64`) and again atomically when claiming the booking (`:98-105`).
- **Caveat 1 - hourly bookings hold nothing**: the hourly flow never writes slot inventory (no `reservedSlotKeys`, no capacity check). Its 10 minutes is only a payment window. Real slot capacity is held only for package bookings (`reserveSlotKeys`, `controllers/rekhaBooking.controller.js:305-315`).
- **Caveat 2 - late capture**: if Razorpay captures after the booking expired or was cancelled, the booking is not confirmed and a full refund operation `paid_unfulfilled` is queued (`services/rekhaPayment.service.js:168-179`).
- Package flow lease: an in-flight reservation uses a separate lease `max(120000, REKHA_RESERVATION_LEASE_MS)` ms (`services/rekhaBookingExpiry.service.js:6`). A booking stuck in `reserving` is compensated by the same worker (`:34-40`). A client retry with the same `Idempotency-Key` returns `202` while `reserving` and `200` once `held` (`controllers/rekhaBooking.controller.js:164-168`).

### 1.3 Payment
1. `POST /bookings/:id/payment-orders` (header `Idempotency-Key`) creates a Razorpay order for `priceSnapshot.totalAmountPaise` (`services/rekhaPayment.service.js:59-123`). Only the booker (`bookedBy`) can do this (`:62`). Returns `{ payment{id,state,amountPaise,currency,pricingConfigVersion}, order{id,amount,currency}, keyId }` (`controllers/rekhaPayment.controller.js:15-19`). `201` for new, `200` for a reused order.
2. Client opens Razorpay Checkout with `keyId`, `order.id`, `order.amount`.
3. `POST /bookings/:id/payments/verify` with `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` verifies the HMAC, fetches the payment from Razorpay, then in a transaction marks it captured and sets the booking `confirmed`, `assignmentState: 'pending'`, `assignmentNextActionAt: now` (`services/rekhaPayment.service.js:125-189`, esp. `:161-167`).
4. A signed webhook `POST /api/rekha/payments/webhook` (raw body, `X-Razorpay-Signature`) does the same server-side and is the authoritative backstop (`server.js:187`, `controllers/rekhaPayment.controller.js:40-51`). It is not called by the app.
5. `GET /bookings/:id/payment-status` returns `{ bookingStatus, payments[...] }` (`services/rekhaPayment.service.js:263-268`). The web polls it up to 8 times at 1.5 s after checkout (`FE/RekhaBookingDetailsPage.jsx` `checkStatusUntilSettled`).
6. There is no balance-stage Razorpay order: `paymentStage: 'balance'` exists in the schema (`models/RekhaPayment.js:40`) but nothing creates one (grep of `paymentStage` and `balancePaymentOrderReference` finds only model and projection lines).

### 1.4 Assignment
- After capture, `assignmentState = 'pending'`. `startRekhaAssignmentOfferWorker` (every 1 s, `server.js:67`, `services/rekhaAssignmentOffer.service.js:185`) offers the booking to one helper at a time. Offer TTL is 3 min (`:17`), maximum 3 offers (`:18`). If the booker picked `selectedHelper` that helper is offered first (`:117-131`). Otherwise the oldest approved active helper not yet offered is chosen (`:48-58`, `:132-135`). It does not filter on `isOnline`, `breakUntil`, `approvedServices` or location (**surprise**, verified in `activeHelperIds`).
- Offers need a captured payment (`:103-107`). If no eligible helper exists the booking retries every 60 s (`:19, 60-63`).
- Helper accept: `POST /api/rekha/helpers/jobs/:id/accept` (`routes/helper.routes.js:38`). It fails if the visit start time (`date` + `slotStart` + `slotOffsetMinutes`) is not in the future (`controllers/rekhaAssignment.controller.js:87-88`, `services/rekhaAssignmentOffer.service.js:78-79`). Acceptance sets `helper`, `visitStatus: 'assigned'`, `assignedAt`, generates a random 4-digit meeting code (stored HMAC-hashed and AES-GCM encrypted) and `assignmentState: 'assigned'` (`services/rekhaVisit.service.js:37-72`, `services/rekhaAssignmentOffer.service.js:86-94`, `services/rekhaMeetingCode.service.js:17-45`).
- After 3 expired or declined offers: `status: 'unfulfilled'`, `assignmentState: 'unfulfilled'`, `capacityReservationState: 'releasing'`, an ops alert, and a queued 100% refund `paid_unfulfilled` (`services/rekhaAssignmentOffer.service.js:65-97`).
- Helper cancel after accept: booking returns to `visitStatus: 'unassigned'`, `assignmentState: 'pending'` (re-offered) and the family gets a `rekha:worker_cancelled` socket event (`services/rekhaVisit.service.js:306-386`).

### 1.5 Meeting code and visit
- Patient reads the code with `GET /bookings/:id/meeting-code` once `status === 'confirmed'`, a helper is set and `visitStatus` is one of `assigned..completed` (`services/rekhaVisit.service.js:388-394`). Response `{ meetingCode: "NNNN", visitStatus }`; otherwise `404 { message: 'Meeting code is not available for this booking.' }` (`controllers/rekhaBooking.controller.js:381-391`).
- The helper enters the code (`POST /helpers/jobs/:id/meeting-code`, `{ code }`, 4 digits). Five wrong attempts lock the code (HTTP 429, `services/rekhaVisit.service.js:86-123`, `controllers/rekhaAssignment.controller.js:129-140`). On success `visitStatus = 'checked_in'`.
- Helper drives `visitStatus` through `POST /helpers/jobs/:id/visit-status` (`controllers/rekhaAssignment.controller.js:142-169`); see section 3 for the transition table. `met_patient` starts the trip timer and turns insurance cover ON (sandbox). `service_ended` stops the timer, turns cover OFF and computes `finalBill` (`services/rekhaVisit.service.js:187-242`).

### 1.6 Final bill, balance, rating, closing
- `finalBill` is written on `service_ended` and returned inside `GET /bookings/:id` and `GET /bookings/:id/timeline` (`models/RekhaBooking.js:154-175`, `controllers/rekhaOperations.controller.js:60`). Fields are in section 2.9.
- `POST /bookings/:id/settle-balance` **does not charge anything** (section 2.7 and section 6).
- Rating: `POST /bookings/:id/ratings` (`controllers/rekhaOperations.controller.js:310-350`).
- `visitStatus: 'closed'` is only ever set by `settle-balance`, and only when a balance is due (`:78-84`). When `balanceDuePaise === 0` the endpoint returns `alreadySettled` without closing (**surprise**; such bookings stay at `service_ended`).

---------------------------------------------------------------------------------------------------

## 2. Endpoint table (Patient and family)

Legend. "Patient" = JWT role `Patient`. Family = a Patient user with an active `PatientFamilyAccess` row for the target patient (`revokedAt: null`). Permissions resolve through `getAuthorizedPatientIds` (`services/patientFamilyAccess.service.js:4-9`): the user's own patient id plus every granted patient for the requested permission. `bookedBy` = the user who created the booking.

Middleware order in `routes/rekha.routes.js`:
- Public (`:51-52`): pricing.
- Per-route `protect + authorizeRoles('Patient','Helper','Admin')` group (`:60-76`): timeline, chat, qr-action, masked-call, shifts, shifts/handover, emergency, ratings, insurance-claims, visit-photos. No `requireActivePatient`, no `requireRekhaIndexes` on these.
- `router.use(protect, authorizeRoles('Patient'), requireActivePatient)` (`:79`) then `/workers` (`:82`), then `router.use(requireRekhaIndexes)` (`:84`) for everything after (slots, patients, bookings, payments, settle, sync-abha, replacement, complaints, list/get/cancel, meeting-code).
- `requireActivePatient`: 403 `Active Patient account required.` when `user.isActive === false` (`:54-57`).
- `requireRekhaIndexes` failure: `503 { message, code: 'REKHA_DATABASE_NOT_READY' | 'REKHA_INDEXES_MISSING' }` (`middleware/rekhaReadiness.middleware.js:3-8`, codes in `utils/rekhaWorkerLoop.js:3-`).
- `requirePaymentInfrastructureReady` failure: `503 { code: 'PAYMENT_DATABASE_NOT_READY' | 'PAYMENT_INDEXES_MISSING' | 'PAYMENT_TRANSACTIONS_UNAVAILABLE' }` (`middleware/paymentReadiness.middleware.js:3-11`). Its text says "pricing administration" but it also gates patient payment routes.
- No rate limiter is attached to any Rekha route (grep of `server.js` and `routes/rekha*.js`).

### 2.1 Catalogue and pricing

| # | Method + path | Auth | Request | Success response | Errors | Source |
|---|---|---|---|---|---|---|
| 1 | `GET /api/rekha/pricing` | none (public) | none | `{ pricing: { version, currency:'INR', components:{REKHA_HALF{amountPaise,availableForBooking:true}, REKHA_FULL{...true}, REKHA_EXTRA_30{...,false}}, hourly:{...full hourly config...}, refundPolicyVersion } }`. Defaults if no config doc: half 14900, full 24900, extra30 4000 paise | 500 | `routes/rekha.routes.js:51`, `controllers/rekhaPricing.controller.js:15-38`, `services/rekhaPricing.service.js:255-265, 7-11` |
| 2 | `POST /api/rekha/pricing/estimate` | none (public) | JSON `{ date 'YYYY-MM-DD' req, slotStart 'HH:MM' req, offsetMinutes int -840..840 default 330, expectedHours number 1..24 req, serviceType (enum) default hospital_visit, addons[] (enum) default [] }`; `unknown(false)` | `{ estimate: { currency, expectedHours, tier 'up_to_3_hours'|'over_3_hours', dayRatePaise, nightRatePaise, graceMinutes, extraBlockMinutes, nightStartHour, nightEndHour, fullSplit{dayMinutes,nightMinutes}, upfrontHours, upfrontSplit, upfrontServiceFeePaise, estimatedServiceFeePaise, addons[{code,label,amountPaise}], addonsPaise, tripProtectionFeePaise, upfrontTotalPaise, estimatedFullTotalPaise, platformFeeBps } }` | 400 `{message:'Validation failed', errors[{field,message}]}`; 400 on `REKHA_INVALID_HOURS`; 500 | `routes/rekha.routes.js:52`, `validations/rekhaBooking.validation.js:22-29`, `controllers/rekhaPricing.controller.js:40-60`, `services/rekhaPricing.service.js:76-159` |
| 3 | `GET /api/hospitals` | none (public, no auth middleware) | query `search` (optional, trimmed, max 100 chars, MongoDB `$text` over name, department names, city, state). **No other filter** (no geo, no department, no pagination) | `{ hospitals: [ { _id, name, partnerType, address{line1,line2,city,state,pinCode,country}, location{type:'Point',coordinates:[lng,lat]}, timeZone, departments[{_id,name,enabled}], opdHours[{dayOfWeek 0-6, intervals[{start,end}]}], gates[], rekhaEnabled, hfrId, bookingConfig{slotIntervalMinutes,defaultSlotCapacity,departmentCapacities[],visitDurations[{code:'half_day'|'full_day',label,minutes}]} } ] }`. Only `rekhaEnabled: true`, sorted by name, unbounded | 500 | `routes/hospital.routes.js:5`, `controllers/hospital.controller.js:20, 47-57`, `models/Hospital.js:9-69` |
| 4 | `GET /api/hospitals/:hospitalId` | none (public) | path ObjectId | `{ hospital: {same public fields} }` | 404 `Hospital not found` (bad id or not rekhaEnabled); 500 | `routes/hospital.routes.js:6`, `controllers/hospital.controller.js:59-69` |
| 5 | `GET /api/rekha/slots` | Patient + active + indexes | query (all required, `unknown(false)`): `hospitalId` 24-hex, `date` `YYYY-MM-DD`, `department` 1..100 chars, `duration` `half_day|full_day` | `{ slots: [ { start 'HH:MM', end 'HH:MM', startAt ISO UTC, offsetMinutes, offsetLabel, slotId 'HH:MM@offset', remainingCapacity } ], duration:{code,label,minutes} }`. Full slots are omitted; today's past slots are filtered | 400 `Validation failed` (with `errors[]`); 400 `Invalid date.`; 404 `Hospital not found.`; 400 `Invalid department or visit duration.`; 400 `Date must be today or later.`; 500 | `routes/rekha.routes.js:92-97`, `validations/rekhaBooking.validation.js:8-13`, `controllers/rekhaBooking.controller.js:85-101`, `services/rekhaSlot.service.js:25-46`, `services/hospitalSlotTime.service.js:~79-86` |
| 6 | `GET /api/rekha/workers` | Patient + active (before indexes gate) | query all optional: `serviceType` (default `hospital_visit`), `locality`, `city`, `language` (case-insensitive regex, escaped), `gender` in `Male|Female|Other`, `excludeHelperId` 24-hex, `includeOffline` (`'true'` includes offline; default only `isOnline`) | `{ workers: [ { id, name, photoUrl, gender, locality, city, languages[], skills[], bio, approvedServices[], workingHours{start,end,daysOfWeek}, isOnline, ratingAvg, ratingCount, completedTripsCount, policeVerified, backgroundChecked, trainingCompleted, isOejaHero, heroReason, onMandatoryBreak, breakUntil } ] }`. Max 50. Approved helpers not on a break; no distance filter | 500 | `routes/rekha.routes.js:82`, `controllers/helper.controller.js:10-33, 138-190` |
| 7 | `GET /api/rekha/patients` | Patient + active + indexes | none | `{ patients: [ { _id, name, age, mobilityNeeds, languagePreference, healthNotes, emergencyContact{name,phone}|null, smsUpdatesPhone, abhaAddress } ] }`. Own patient plus every patient with an active `canBook: true` grant | 500 | `routes/rekha.routes.js:98`, `controllers/rekhaBooking.controller.js:59-83` |

Enums (all in `constants/rekha.js`):
- `serviceType` (`REKHA_SERVICE_TYPES`, `:5-10`): `hospital_visit | report_pickup | park_walk | approved_addon`.
- `bookingMode` (`:19`): `instant | scheduled`.
- Travel mode (`:21`): `cab | auto | ambulance | own_vehicle` (empty string `''` also accepted on input).
- Duration code (Joi, `validations/rekhaBooking.validation.js:46`): `half_day | full_day | hourly`. The model enum is the same (`models/RekhaBooking.js:56`). Hospital `visitDurations[].code` only allows `half_day|full_day` (`models/Hospital.js:44`).
- Add-on codes reuse the service-type list (`validations/rekhaBooking.validation.js:28, 59`). Default add-on prices in paise: `report_pickup 10000`, `park_walk 8000`, `approved_addon 10000`; `hospital_visit` as an add-on prices to 0 (`constants/rekha.js:76-80`, `services/rekhaPricing.service.js:~123-125`).
- Default hourly config (`constants/rekha.js:52-81`): up to 3 h day/night 10000/12500 paise per hour; over 3 h day/night 8000/10000 (from hour zero); night 20:00-06:00 (hospital-less, uses the supplied `offsetMinutes`); grace 0 min up to 2 h, 10 min for 2-6 h, 20 min over 6 h; extra block 30 min; prepay 3 h when expectedHours is over 3; trip protection fee 1500 paise; platform fee 1500 bps; default lock lead 120 min; worker free-cancel window 4 min; max shift 8 h; mandatory break 5 h; overlap 5 min. The live values come from `GET /rekha/pricing` -> `pricing.hourly`.

### 2.2 Bookings

| # | Method + path | Auth / permission | Request | Success | Errors | Source |
|---|---|---|---|---|---|---|
| 8 | `POST /api/rekha/bookings` | Patient + active + indexes; `canBook` for `patientId` (own patient always) | Header `Idempotency-Key` **required**: string, 8..128 chars, `^[A-Za-z0-9._:-]+$`, else `400 {message:'A valid Idempotency-Key header is required.'}`. Body in section 2.3. Header check runs before Joi | `201 { booking, quote? }` (new). `quote` only on the hourly flow. Same key + same body while `held`: `200 { booking }`; while `reserving`: `202 { booking, retryAfterMs:1000 }` | 400 Joi `Validation failed` + `errors[]`; 400 report pickup without auth note/url `Report pickup requires family signed authorisation and ID uploaded in the app.`; 404 `Patient record not found.` (no canBook); 400 `Selected Rekha worker is not verified or unavailable.`; 409 worker on break; 400 worker not approved for service; 409 `Idempotency-Key was already used with a different booking request.`; 409 `This idempotent booking request has already completed or expired.`; 404 `Hospital not found.`; 400 `Invalid booking date.` / `Department is not available.` / `Visit duration is not available.` / `Selected time is outside hospital OPD hours.` / `Selected time has already passed.` / DST ambiguity; 409 `That time is no longer available. Choose another slot.` (SLOT_FULL); 503 `Rekha pricing is not available. Please retry later.` (package flow); 503 readiness; 500 | `routes/rekha.routes.js:86-91, 99`, `controllers/rekhaBooking.controller.js:103-351` |
| 9 | `GET /api/rekha/bookings` | Patient + active + indexes; `canTrack` | none | `{ bookings: [publicBooking...] }` newest first, no pagination, excludes `reserving` rows, hospital populated (`name,address,location,timeZone,gates`), helper replaced by public card + `assignmentStatus:'assigned'` | 500 | `routes/rekha.routes.js:107`, `controllers/rekhaBooking.controller.js:353-364` |
| 10 | `GET /api/rekha/bookings/:bookingId` | same, `canTrack` | none | `{ booking: publicBooking }` | 404 `Booking not found.`; 500 | `routes/rekha.routes.js:109`, `controllers/rekhaBooking.controller.js:366-379` |
| 11 | `POST /api/rekha/bookings/:bookingId/cancel` | Patient + active + indexes; `canBook` | none (optional `x-request-id` header is only used as an audit id) | `200 { booking }`. `202 { message:'Cancellation accepted; reserved capacity is being released.', booking }` when a reservation lease is still active | 404 `Active booking not found.`; 409 `{ code:'INSTANT_BOOKING_NO_CANCEL', message }`; 500 | `routes/rekha.routes.js:110`, `controllers/rekhaBooking.controller.js:393-424`, `services/rekhaRefund.service.js:116-170` |

`publicBooking` (`controllers/rekhaBooking.controller.js:24-44`) strips: `idempotencyKey, requestFingerprint, reservationLeaseUntil, reservedSlotKeys, capacityReservationState, reservationFailureCode, meetingCode*, paymentOrderReference, balancePaymentOrderReference`. The list/get queries additionally drop those fields in `.select(...)` (`:357, 371`). Consequence: **the app cannot see `capacityReservationState`**; use `status` plus `expiresAt`. The helper object becomes `toPublicWorkerCard(helper)` (fields as endpoint 6 plus `assignmentStatus:'assigned'`). `helper.id` is the helper id, not the user id. Booking fields returned: `_id, patient, bookedBy, hospital, department, date, slotStart, slotOffsetMinutes, durationCode, durationMinutes, notes, serviceType, bookingMode, expectedHours, lockTimeAt, pickupAddress, dropAddress, preferredTravelMode, patientSnapshot, selectedHelper, workerAcceptedAt, addons, reportAuthorization, status, expiresAt, helper, assignmentState, assignmentOfferCount, activeAssignmentOffer, assignmentNextActionAt, assignmentRequestId, visitStatus, assignedAt, checkedInAt, visitStartedAt, completedAt, travelLog, tripTimer{startedAt,endedAt,elapsedMinutes,lastKnownGps{lat,lng,updatedAt}}, insurance, shiftCount, activeShift, shiftAlertSentAt, hasActiveEmergency, finalBill, abhaSync, priceSnapshot, createdAt, updatedAt` (`models/RekhaBooking.js:48-191`). `tripTimer.lastKnownGps` is therefore pollable through the booking GET (location, see 2.11).

Cancellation rules (`services/rekhaRefund.service.js:116-170`, `controllers/rekhaBooking.controller.js:400-406`):
- Instant lock: `bookingMode === 'instant'` and `status === 'confirmed'` returns 409 `INSTANT_BOOKING_NO_CANCEL`. An instant booking still in `pending_payment` can be cancelled.
- Cancellable only when `status` is `pending_payment|confirmed` AND `visitStatus` is `unassigned|assigned|null`. Any later visit state (for example `on_the_way`) returns 404 `Active booking not found.` (the same message as not found).
- Cancelling sets `status: 'cancelled'`, `capacityReservationState: 'releasing'`, `expiresAt: null`.
- Refund determination, per captured payment, in the same transaction (an audit event plus a queued `RefundOperation`): if `lockTimeAt` is set, now before lock gives `cancellation_before_lock` (100%), else `cancellation_after_lock` (50%); with no `lockTimeAt` (package flow): at least 6 h before the visit gives `cancellation_early` (100%), less gives `cancellation_late` (50%) (`:138-152`). Percentages come from the stored policy (`services/rekhaPricing.service.js:13-22`: 100/50/100/100/100/50/100). 50% is `floor(captured/2)`.
- An unpaid `pending_payment` booking has no payment rows, so the cancel creates no refund.
- Refunds are executed, not only recorded: `startRekhaRefundWorker` runs every 5 s (`server.js:68`, `services/rekhaRefund.service.js:465`) and calls Razorpay's refund API (`:396`, `services/rekhaRazorpay.service.js:39-47`). Refund progress is visible to the patient only indirectly through `payment-status` (`state: refund_pending|partially_refunded|refunded`). **Unverified**: whether the `RekhaPayment.state` actually moves to `refunded` on success (the `finalize` code at `services/rekhaRefund.service.js:243-` was only partly read).
- No socket event or push is emitted on cancel (grep: no `emitRekhaEvent` in `cancelMyRekhaBooking` or `cancelBooking`).

### 2.3 Create-booking body (Joi, `validations/rekhaBooking.validation.js:15-66`)

`validateRequest` runs `schema.validate(body, { abortEarly:false, stripUnknown:true })` and returns the first error set (`middleware/validate.middleware.js:3-31`). Because the schema calls `.unknown(false)`, unknown keys are **rejected with 400 `"x" is not allowed`**, not stripped. This was checked by running Joi locally, so the app must send exactly the documented keys.

| Field | Rule |
|---|---|
| `patientId` | 24-hex, required |
| `hospitalId` | 24-hex; required when `serviceType === 'hospital_visit'`, otherwise optional/`''`/`null` |
| `department` | string 1..100; required unless `duration === 'hourly'`, where it defaults to `General OPD` |
| `date` | `YYYY-MM-DD`, required (the hourly flow only checks it is a real calendar date, it does NOT reject past dates; package flow does) |
| `slotStart` | `HH:MM` 24 h, required |
| `offsetMinutes` | int -840..840. Hourly default 330 (`controllers/rekhaBooking.controller.js:190`); package flow should send the slot's `offsetMinutes` (DST ambiguity otherwise) |
| `duration` | `half_day|full_day|hourly`, default `hourly` |
| `expectedHours` | number 1..24 (fractions allowed); required when `duration === 'hourly'` |
| `serviceType` | enum above, default `hospital_visit` |
| `bookingMode` | `instant|scheduled`, default `scheduled` |
| `lockTimeAt` | ISO date, optional/null. Only used by the hourly flow: instant gives now; scheduled gives the supplied value or `start - 120 min` (`:206-210`) |
| `selectedHelperId` | 24-hex, optional/''/null. Must be an Approved helper not on break and approved for the service type (empty `approvedServices` means any) (`:130-144`) |
| `pickupAddress`, `dropAddress` | `{ text<=300 default '', locality<=120 default '', lat -90..90|null, lng -180..180|null }` |
| `preferredTravelMode` | `cab|auto|ambulance|own_vehicle|''`, default `''` |
| `addons` | array of service-type codes, default `[]` |
| `reportAuthorization` | `{ signedAuthNote<=500, signedAuthUrl<=500, idDocUrl<=500 }` all `''`-able. Mandatory rule is in the controller: for `report_pickup` at least one of `signedAuthUrl` or `signedAuthNote` must be non-empty (`:121-126`). `idDocUrl` is stored but not enforced |
| `notes` | string <=1000, default `''` |

Behavioural notes:
- Idempotency fingerprint covers `patientId, hospitalId, department, date, slotStart, offsetMinutes, duration, expectedHours, serviceType, bookingMode, selectedHelperId, notes` only (`:147-160`). Changing addresses, travel mode or add-ons while keeping the same key does NOT trigger the 409 and returns the original booking.
- `report_pickup` always adds the `report_pickup` add-on fee even if `addons` omits it (`services/rekhaPricing.service.js:~127-131`).
- Hourly price at creation: `totalAmountPaise = upfrontTotalPaise` = upfront service fee + add-ons + trip protection; `estimatedFullTotalPaise` is the full estimate (`:285-326`). For `expectedHours > 3`, only 3 h are charged upfront (rate tier is "over 3 h" for the whole duration) (`services/rekhaPricing.service.js:76-110`).
- Package price = flat `REKHA_HALF` or `REKHA_FULL` from the pricing config (`:269-283`); no trip protection fee (`insurance.tripProtectionFeePaise` is 0 for package bookings, hourly sets it).
- Identity of the booking created through the Android package form (`BookRekhaScreen`) is the package flow (`duration: half_day|full_day`).

### 2.4 Payment endpoints

All three: Patient + active + indexes + `requirePaymentInfrastructureReady`; **booker only** (`bookedBy === req.user._id`, not family) (`services/rekhaPayment.service.js:62, 264`).

| # | Method + path | Request | Success | Errors | Source |
|---|---|---|---|---|---|
| 12 | `POST /api/rekha/bookings/:bookingId/payment-orders` | Header `Idempotency-Key` required (same 8..128 / charset rule), body ignored (`{}`) | `201` (new) or `200` (reused): `{ payment:{id,state,amountPaise,currency,pricingConfigVersion}, order:{id,amount,currency:'INR'}, keyId }` | 400 missing key; 404 `Booking not found.`; 409 `BOOKING_NOT_PAYABLE`; 409 `BOOKING_PRICE_INVALID`; 409 `PAYMENT_ORDER_RECONCILIATION_REQUIRED`; 409 `PAYMENT_ATTEMPT_EXISTS`; 409 `PAYMENT_ORDER_IN_PROGRESS`; 502 `PAYMENT_ORDER_RESPONSE_INVALID`; 503 `REKHA_PAYMENT_PROVIDER_NOT_READY` / readiness codes. Any status 500 or above is masked as `Rekha payment service is unavailable.` | `routes/rekha.routes.js:100`, `controllers/rekhaPayment.controller.js:5-21`, `services/rekhaPayment.service.js:59-123` |
| 13 | `POST /api/rekha/bookings/:bookingId/payments/verify` | `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` all non-empty strings | `200 { payment:{state,captureState,amountPaise,currency,capturedAmountPaise} }` | 400 `Provider verification fields are required.`; 404 `Payment order not found.`; 400 `PAYMENT_SIGNATURE_INVALID`; 409 `PAYMENT_PROVIDER_DETAILS_MISMATCH`; 503 | `routes/rekha.routes.js:101`, `controllers/rekhaPayment.controller.js:23-31`, `services/rekhaPayment.service.js:125-136` |
| 14 | `GET /api/rekha/bookings/:bookingId/payment-status` | none | `200 { bookingStatus, payments:[{ _id, state, captureState, amountPaise, currency, capturedAmountPaise, refundedAmountPaise, capturedAt, createdAt }] }` newest attempt first | 404 `Booking not found.`; 503 | `routes/rekha.routes.js:102`, `services/rekhaPayment.service.js:263-268` |

Important payment facts:
- One order per booking: after the first order the booking holds `paymentOrderReference`; a second `payment-orders` call with a *different* key returns 409 `PAYMENT_ATTEMPT_EXISTS` (`:77`). Retrying with the *same* key returns the same order `200` unless it is already captured (`:72-76`). The app must persist one key per booking (web: `getOrCreateOrderKey(bookingId)`).
- The `payment.state` enum: `order_pending, order_created, authorized, captured, failed, refund_pending, partially_refunded, refunded, reconciliation_required`; `captureState`: `pending, authorized, captured, failed` (`models/RekhaPayment.js:53-54`).
- Booking becomes `confirmed` only when Razorpay reports status `captured` and the booking is still eligible; `authorized` or `failed` only update the payment row (`services/rekhaPayment.service.js:143-151`).
- Razorpay config required: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`; `RAZORPAY_MOCK=true` or any key/secret matching `placeholder|mock` makes every order fail with `REKHA_PAYMENT_PROVIDER_NOT_READY` (503) (`services/rekhaRazorpay.service.js:5-13`). Key prefix must be `rzp_test_` or `rzp_live_` (`:21-26`). `RAZORPAY_WEBHOOK_SECRET` is needed for the webhook (`:15`).
- Payment, refund, assignment and visit transactions require a MongoDB replica set or sharded cluster (`services/rekhaVisit.service.js:20-35`, `services/paymentDatabaseReadiness.service.js:80-86`).
- The app must use the Razorpay mobile checkout (`keyId`, `order.id`, `order.amount`); `verify` expects the three Razorpay callback fields. **Unverified**: which Razorpay React Native/Expo package works with Expo SDK 54 (not covered by the backend).

### 2.5 Meeting code, timeline, chat

All of these use `assertChatParticipant` for Patients: allowed when `booking.bookedBy === user` OR the booking's patient is in the user's `canTrack` set (`services/rekhaChat.service.js:49-55`); otherwise 403 `Not authorized to access this booking chat.`; missing booking 404 `Booking not found.` (`:36`). Note it is `canTrack`, never `canBook`.

| # | Method + path | Request | Success | Errors | Source |
|---|---|---|---|---|---|
| 15 | `GET /api/rekha/bookings/:bookingId/meeting-code` | none; `canTrack` through `getAuthorizedPatientMeetingCode` | `{ meetingCode:'0000'-'9999', visitStatus }` | 404 `Meeting code is not available for this booking.` (not confirmed, no helper, or visitStatus `closed` or `unassigned`); 500 `Meeting code is temporarily unavailable.` | `routes/rekha.routes.js:108`, `controllers/rekhaBooking.controller.js:381-391`, `services/rekhaVisit.service.js:388-394` |
| 16 | `GET /api/rekha/bookings/:bookingId/timeline` | none | `{ bookingId, visitStatus, travelLog, tripTimer, insurance, finalBill, abhaSync, hasActiveEmergency, steps:[VisitStep], shifts:[RekhaShift populated], emergencies:[...], ratings:[RekhaRating] }`. `steps[]` fields: `eventId, booking, step, actorUser, actorRole, requestId, occurredAt, attemptsRemaining, gps{lat,lng}, note` (`models/VisitStep.js`). `step` enum: `assigned, meeting_code_failed, on_the_way, met_patient, checked_in, at_hospital, in_queue, in_progress, test_done, leaving, service_ended, completed, closed, shift_handover_started, shift_handed_over, emergency_triggered, worker_cancelled_accepted`. **There is no `booked` or `locked` step**; the "booked/locked" entries in `REKHA_BLUEPRINT_TIMELINE` (`constants/rekha.js:39-50`) are not events | 403/404 as above; 500 | `routes/rekha.routes.js:60`, `controllers/rekhaOperations.controller.js:45-69` |
| 17 | `GET /api/rekha/bookings/:bookingId/chat` | none | `{ messages: [RekhaChatMessage] }` oldest first, **hard-limited to 300 messages**, no pagination or `since` parameter | 403/404; 500 `Unable to load booking chat.` | `routes/rekha.routes.js:61`, `services/rekhaChat.service.js:60-63` |
| 18 | `POST /api/rekha/bookings/:bookingId/chat` | JSON `{ messageType?: 'text'|'slip'|'report'|'receipt'|'qr_payment_request'|'system' (default 'text'), text?<=2000, attachmentUrl?<=500, attachmentName?<=200, attachmentMimeType?<=100 }`. No Joi validation on this route. `qr_payment_request` is rejected for non-Helpers (403) | `201 { message: RekhaChatMessage }` | 403 `Only the assigned Rekha worker may submit a hospital/lab QR payment request.`; 403/404 participant; an invalid `messageType` or over-long field throws a Mongoose ValidationError that surfaces as **500** `Unable to send chat message.` (no 400 mapping); empty message with no text and no attachment is accepted (**unverified**: no emptiness check seen in `sendBookingChatMessage`) | `routes/rekha.routes.js:62`, `controllers/rekhaOperations.controller.js:184-199`, `services/rekhaChat.service.js:65-129`, `models/RekhaChatMessage.js:23-40` |

`RekhaChatMessage` fields (`models/RekhaChatMessage.js`): `_id, booking, senderUser, senderRole (Patient|Helper|Admin|System), senderName, messageType, text, attachmentUrl, attachmentName, attachmentMimeType, qrPayment{ qrImageUrl, upiUri, payeeName, payeeVpa, amountPaise, purpose, status pending_approval|approved_paid|rejected|flagged_fake_qr, approvedBy, approvedAt, paidReference, receiptUrl, flaggedAt, flagReason }, savedToAbha, savedMedicalRecordId, createdAt, updatedAt`.

Chat attachments (**no chat-specific upload exists**): the chat only stores an `attachmentUrl` string. Files are uploaded through the generic `POST /api/upload` (`routes/upload.routes.js:9-19`, `protect` only): multipart field name **`file`**, one file, PDF/JPEG/PNG only, 10 MB limit, validated by extension plus magic bytes (`middleware/cloudinaryUploadStorage.js:7-10, 96-110, 216-217`), stored on Cloudinary folder `oejaswasthsetu/medical-records` (`middleware/upload.js:12`); response `{ message, url }` where `url` is the Cloudinary secure URL (public-style, not signed, no expiry in this code path; **unverified** whether the Cloudinary account enforces authenticated delivery). The URL is then posted as `attachmentUrl`. The web details page just renders `attachmentUrl` as a link (`FE/RekhaBookingDetailsPage.jsx:537-540`). Whether a patient is expected to attach files is unverified; the web chat form only sends `{ messageType:'text', text }` (`:255`).

### 2.6 QR payment action and masked call

| # | Method + path | Request | Success | Errors | Source |
|---|---|---|---|---|---|
| 19 | `POST /api/rekha/bookings/:bookingId/chat/:messageId/qr-action` | `{ action: 'approve'|'reject'|'flag_fake_qr'|'attach_receipt', paidReference?, flagReason?, receiptUrl? }`. Patient (or Admin) may use `approve|reject|flag_fake_qr`; `attach_receipt` is Helper-only (403 for Patient) | `200 { message: RekhaChatMessage, complaint? }` | 404 `QR payment request not found.`; 403 `Only the family booker can approve, reject, or flag a QR payment.`; 400 `Unsupported QR action.`; 403/404 participant | `routes/rekha.routes.js:63`, `services/rekhaChat.service.js:131-197` |
| 20 | `POST /api/rekha/bookings/:bookingId/masked-call` | none | `200 { maskedCall:{ provider, maskedBridgeNumber, sessionPin (6 hex chars), expiresAt (now + 15 min), privacyNotice } }` | 409 `No Rekha worker is assigned yet to call.`; 403/404 | `routes/rekha.routes.js:64`, `services/rekhaChat.service.js:203-227` |

QR semantics (verified): **no money moves anywhere in the backend for a QR action**. `approve` only sets `qrPayment.status='approved_paid'`, `approvedBy`, `approvedAt`, optional `paidReference` (`:159-163`); `reject` sets `rejected` (`:164-165`); `flag_fake_qr` sets `flagged_fake_qr`, `flaggedAt`, `flagReason` (default `Suspected fake or mismatched QR code`) and creates a critical `RekhaComplaint` with `category:'fake_qr'`, `refundFirstRequired: true`, `refundFirstStatus:'pending_ops_refund'`, `claimedLossPaise = qr amount` (`:166-182`). The app is expected to let the family pay the hospital QR themselves in their UPI app ("Approve & Pay Directly" in the web). `paidReference` has no format validation. Any approve call works on any status of the message (no check that it is still `pending_approval`; **verified by absence** in `respondToQrPaymentRequest`). Emits `rekha:qr_updated`.

Masked call semantics (verified): **this is a stub**. It returns env-configured `REKHA_MASKED_CALL_PROVIDER` (default `Oeja-MaskedBridge-Sandbox`), `REKHA_MASKED_BRIDGE_NUMBER` (default `+91-80-4719-0108`) and a random PIN, and only logs; no telephony provider is invoked and the PIN is not bound to either party (`services/rekhaChat.service.js:203-227`).

### 2.7 Final bill, settle-balance, ABHA sync

| # | Method + path | Auth | Request | Success | Errors | Source |
|---|---|---|---|---|---|---|
| 21 | `POST /api/rekha/bookings/:bookingId/settle-balance` | Patient + active + indexes; **booker only** (`bookedBy`) | none | `200 { booking, settled:true }` or `200 { booking, alreadySettled:true }` (returns the full unfiltered Mongoose document, including internal fields) | 404 `Booking not found.`; 409 `Final bill is generated only after Service ended.`; 500 | `routes/rekha.routes.js:103`, `controllers/rekhaOperations.controller.js:71-94` |
| 22 | `POST /api/rekha/bookings/:bookingId/sync-abha` | Patient + active + indexes; `bookedBy` or `canTrack` | `{ consentGiven: true (required), queueOejaScan?: bool }` | `{ synced:true, recordsSavedCount, recordIds[], abhaSync }` | 400 `Explicit user consent is required before saving reports to ABHA and Oeja Vault.`; 403/404 participant | `routes/rekha.routes.js:104`, `controllers/rekhaOperations.controller.js:97-174` |

settle-balance (verified): **it charges nothing**. It marks `finalBill.balancePaymentStatus='paid'`, `balancePaidAt=now`, `visitStatus='closed'`, saves, and records a `closed` visit step with note `Balance Rs X settled in-app.` (`:81-91`). No Razorpay order, no `RekhaPayment` of stage `balance`, no ledger entry. There is no real balance payment path anywhere in the backend. If `balanceDuePaise === 0` it returns `alreadySettled` and does not close the booking (`:78-80`). It does not check `status`, `visitStatus` or who owns the money, only `finalBill.computedAt`.

sync-abha (verified): it copies chat messages of type `report|slip|receipt` that are not yet `savedToAbha` into `MedicalRecord` rows (`type` Report/Prescription/Bill, `source:'rekha'`, `fileUrl = attachmentUrl`) and sets `abhaSync.*` on the booking. If there are no such messages it writes one `Visit Note` summary record (`:105-149`). **No ABDM/ABHA API call is made** (the handler imports none); `abhaSync.synced:true` is a database flag only. `queueOejaScan` only stores a boolean. The created records have `fileUrl` but no `fileKey`, and the Vault list endpoint filters on `fileKey: { $exists:true, $ne:'' }` (`controllers/vault.controller.js:450-453`), so these records likely **do not appear in `GET /vault/records`** (inferred from the filter; not run). `ABDM_FHIR_MAP.rekha` is `shareable:false` (`constants/vault.js:19`), consistent with "ABHA: nothing" in the visit photo handler. Repeat calls are idempotent per message but create another `Visit Note` each time when there are no attachment messages (`:134-149`).

### 2.8 Shifts (bookings longer than 8 hours)

| # | Method + path | Auth | Request | Success | Errors | Source |
|---|---|---|---|---|---|---|
| 23 | `GET /api/rekha/bookings/:bookingId/shifts` | participant (`canTrack`/booker) | none | `{ shifts: [RekhaShift populated: helper and replacementHelper with user{firstName,lastName}, locality, gender, ratingAvg, isOejaHero] }` ordered by `shiftNumber` | 403/404; 500 | `routes/rekha.routes.js:65`, `controllers/rekhaOperations.controller.js:224-230`, `services/rekhaShift.service.js:8-12` |
| 24 | `POST /api/rekha/bookings/:bookingId/shifts/replacement` | Patient + active + indexes (**no booking ownership check**, see section 6) | `{ replacementHelperId: ObjectId }` | `{ shift }` (`status:'handover_pending'`) | 400 `Valid replacementHelperId is required.`; 404 `Active confirmed booking not found.`; 409 no active primary worker; 400 same worker; 400 `Selected replacement worker is not verified.`; 409 replacement on break | `routes/rekha.routes.js:105`, `controllers/rekhaOperations.controller.js:232-243`, `services/rekhaShift.service.js:37-83` |
| 25 | `POST /api/rekha/bookings/:bookingId/shifts/handover` | Patient/Helper/Admin, **no booking ownership check** | `{ familyConfirmedArrival?: bool, handoverNotes?<=1000 }`. Patient with `familyConfirmedArrival:true` bypasses the replacement/overlap checks | `{ previousShift, nextShift|null, workerABreakUntil }` | 404 `No active shift found to hand over.`; 409 `{code:'PATIENT_NEVER_LEFT_ALONE'}`; 409 `{code:'OVERLAP_IN_PROGRESS', remainingSeconds}` | `routes/rekha.routes.js:66`, `controllers/rekhaOperations.controller.js:256-267`, `services/rekhaShift.service.js:144-240` |

The first shift row is created lazily by `ensureActiveShift` when a replacement is chosen (`services/rekhaShift.service.js:14-32`). Calling `shifts/handover` before any replacement was chosen returns 404 `No active shift found to hand over.` because no shift row exists yet. **Unverified**: no worker or cron creates the shift row or alerts at the 8 h mark (`shiftAlertSentAt` is only written in `selectReplacementWorker`).

### 2.9 Final bill fields

`booking.finalBill` and `timeline.finalBill` (`models/RekhaBooking.js:154-175`, computed in `services/rekhaPricing.service.js:161-247`): `computedAt, bookedHours, actualMinutes, graceMinutesApplied, extraHalfHourBlocks, billableMinutes, dayMinutes, nightMinutes, serviceFeePaise, addonsPaise, tripProtectionFeePaise, totalAmountPaise, upfrontPaidPaise, balanceDuePaise, refundDuePaise, balancePaymentStatus ('not_required'|'pending'|'paid'), balancePaidAt, platformFeePaise, workerGrossPaise, workerNetPaise`. Note the model drops `dayRatePaise` and `nightRatePaise` because they are not in the schema. `platformFeePaise`, `workerGrossPaise`, `workerNetPaise` are worker-payout internals that the patient endpoints still return. `refundDuePaise` (over-payment) is computed but **never acted on** (grep of `refundDuePaise` finds only the calculator). Package bookings also get hourly-rate final bills at `service_ended` (`services/rekhaVisit.service.js:216-231`): `bookedHours` is `expectedHours` (rounded from the package minutes) and `upfrontPaidPaise` is the package price, so the computed balance for package bookings is **unverified as intended behaviour**.

### 2.10 Emergency, ratings, complaints, claims

| # | Method + path | Auth | Request | Success | Errors | Source |
|---|---|---|---|---|---|---|
| 26 | `POST /api/rekha/bookings/:bookingId/emergency` | Patient or Helper, participant | `{ called108First?: bool, gps?:{lat,lng}, description?: string }`. `description` truncation: model max 1500 (a longer value raises a Mongoose error, 500) | `201 { incident }`. Fields: `booking, helper, triggeredByUser, triggeredByRole, called108First, called108At, gps{lat,lng}, description, severity:'critical', status:'active', opsTimeline[], heroNominated` | 403/404; 500. Allowed at any booking status (**no status check**). Multiple incidents can be created | `routes/rekha.routes.js:67`, `controllers/rekhaOperations.controller.js:270-282`, `services/rekhaEmergency.service.js:13-82` |
| 27 | `POST /api/rekha/bookings/:bookingId/ratings` | Patient or Helper, participant | `{ stars: integer 1..5, tags?: string[] (first 8, each <=50), comment?<=1000 }` | `201 { rating }` (upsert: a second call overwrites the first) | 409 `No worker was assigned to this booking.`; 400 `Rating must be an integer from 1 to 5.`; 403/404. **No check that the visit ended** | `routes/rekha.routes.js:68`, `controllers/rekhaOperations.controller.js:310-350`, `models/RekhaRating.js` |
| 28 | `POST /api/rekha/bookings/:bookingId/complaints` | Patient + active + indexes, participant | `{ category?: 'fake_qr'|'off_app_deal'|'late_arrival'|'misconduct'|'billing_dispute'|'other' (default 'other'), description: required non-empty (max 2000), claimedLossPaise?: safe integer }` | `201 { complaint }` (`severity`: critical for `fake_qr` and `off_app_deal`, else medium; `refundFirstRequired` true only for `fake_qr`) | 400 `Complaint description is required.`; **an invalid category or a 2000+ character description is not validated and surfaces as 500** `Unable to submit complaint.` | `routes/rekha.routes.js:106`, `controllers/rekhaOperations.controller.js:352-372`, `models/RekhaComplaint.js:23-27` |
| 29 | `POST /api/rekha/bookings/:bookingId/insurance-claims` | Patient, Helper or Admin, participant (so a patient or family member with `canTrack` can file) | `{ coverType: 'worker_accident'|'patient_liability'|'trip_damage' (required), incidentDescription: required (max 2000), photoUrls?: string[] (first 10), hospitalPaperUrls?: string[] (first 10), estimatedClaimPaise?: safe int }` | `201 { claim }`; booking `insurance.coverStatus` becomes `claim_open` | 400 `Valid coverType (...) is required.`; 400 `Incident description is required.`; 403/404 | `routes/rekha.routes.js:69`, `controllers/rekhaOperations.controller.js:429-454`, `models/RekhaInsuranceClaim.js` |

Ratings/claims/complaints: there is **no patient endpoint to list complaints, claims or emergencies** (admin lists exist at `routes/admin.routes.js:85-91`); the patient only sees ratings and emergencies through `timeline` (`ratings[]`, `emergencies[]`) (`controllers/rekhaOperations.controller.js:48-67`). Complaint and claim status is invisible to the patient app.

### 2.11 Visit photos and location

| # | Method + path | Auth | Request | Success | Errors | Source |
|---|---|---|---|---|---|---|
| 30 | `POST /api/rekha/bookings/:bookingId/visit-photos` | Patient or Helper, participant (`canTrack` is enough to write into the patient's Vault) | `multipart/form-data`: file field **`photo`** (single). Optional text fields `caption` (title, max 200 used) and `notes` (max 500 used). MIME must be `image/jpeg` or `image/png` (checked from the multipart mimetype, then magic bytes in `ingestBufferToVault`). Size limit 15 MB (`VAULT_MAX_FILE_SIZE_BYTES`), memory storage | `201 { message:'Rekha visit photo saved privately to Oeja Vault (not shared on ABHA).', vaultRecord }` (`type:'Photo'`, `source:'rekha'`, metadata `rekhaBookingId`, `visitStatus`) | 400 `Visit photo file (JPEG or PNG) is required.`; 400 `Rekha visit photos must be JPEG or PNG images.`; multer `LIMIT_FILE_SIZE` is not mapped on this route, so the global error handler decides the response (**unverified** status); 400 magic-byte and 400/404 vault ingest errors; 403/404 participant | `routes/rekha.routes.js:45-48, 70-76`, `controllers/rekhaOperations.controller.js:639-677`, `services/vaultIngest.service.js:51-120`, `constants/vault.js:21-29` |

Viewing photos: they are normal Vault records. `GET /api/vault/records` (Patient, optionally `?patientId=` with family `canView`) lists them (filter `type`, `source` query is not verified), and `GET /api/vault/records/:id/download` returns `{ downloadUrl, expiresIn: 300 }`, a signed URL valid 5 minutes (`constants/vault.js:27`, `controllers/vault.controller.js:504-565`, `routes/vault.routes.js:170-176`). The download route is behind `requireVaultPlan({ allowGraceReadOnly:true })`. **Unverified**: whether `ingestBufferToVault` itself enforces a Vault plan, consent or storage quota for `source:'rekha'` (only the first 120 lines were read).

Location: **there is no patient-callable location endpoint.** The helper pushes GPS with `POST /api/rekha/helpers/jobs/:id/location { lat, lng }` (`routes/helper.routes.js:43`, `controllers/rekhaAssignment.controller.js:171-181`). It is written to `tripTimer.lastKnownGps{lat,lng,updatedAt}` and `Helper.currentLocation`, and emitted as `rekha:location_update` (`services/rekhaVisit.service.js:276-299`). The patient can poll `GET /bookings/:id` (`tripTimer.lastKnownGps`) or listen on the socket. GPS also arrives inside `visit-status` calls and shows up in `timeline.steps[].gps`. There is no ETA, polyline, route or "worker location history" API.

### 2.12 Family access (needed to book for relatives)

| Method + path | Auth | Request | Success | Source |
|---|---|---|---|---|
| `POST /api/patients/family-access` | Patient + active + indexes (owner grants access to their own patient record) | `{ email (<=254, required), canBook?, canTrack?, canView? }`, at least one true (Joi custom, `unknown(false)`) | `201 { access:{_id,canBook,canTrack,canView,grantedAt} }`; `202 { message:'If this email belongs to another active Patient account, eligible access has been updated.' }` when the email is unknown (anti-enumeration) | `routes/patient.routes.js:45`, `validations/rekhaBooking.validation.js:68-73`, `controllers/patientFamilyAccess.controller.js:6-27` |
| `GET /api/patients/family-access` | same | none | `{ access:[{ _id, familyUser{firstName,lastName,email}, canBook, canTrack, canView, grantedAt }] }` | `routes/patient.routes.js:44`, `controllers/patientFamilyAccess.controller.js:29-36` |
| `DELETE /api/patients/family-access/:accessId` | same | none | `{ message:'Family access revoked.' }`; 404 `Active family access not found.` | `routes/patient.routes.js:46`, `controllers/patientFamilyAccess.controller.js:38-46` |

Permission matrix as implemented:

| Capability | Booker (`bookedBy`) | Family `canBook` | Family `canTrack` | Family `canView` |
|---|---|---|---|---|
| Create booking for patient | yes (own) | yes | no | no |
| `GET /rekha/patients` list | own + `canBook` patients | | | |
| List/get bookings, meeting code | needs `canTrack` or own patient | | yes | no |
| Cancel | needs `canBook` or own patient | yes | no | no |
| payment-orders, verify, payment-status, settle-balance | yes, **booker only** | no | no | no |
| Chat, timeline, shifts GET, qr-action, masked-call, emergency, ratings, insurance, visit photos, sync-abha | yes | | yes | no |
| Vault view of the resulting photos | | | | `canView` |

Sources: `services/patientFamilyAccess.service.js:4-9`, `controllers/rekhaBooking.controller.js:61, 109, 355, 369, 383, 396`, `services/rekhaPayment.service.js:62, 264`, `controllers/rekhaOperations.controller.js:73`, `services/rekhaChat.service.js:49-55`.

---------------------------------------------------------------------------------------------------

## 3. State machines

### 3.1 `booking.status` (`models/RekhaBooking.js:95`)
`pending_payment | confirmed | cancelled | expired | unfulfilled`

| Transition | Cause | Where |
|---|---|---|
| (none) -> `pending_payment` | `POST /bookings` (Patient) | `controllers/rekhaBooking.controller.js:245, 299` |
| `pending_payment` -> `confirmed` | Razorpay capture verified by `payments/verify` (Patient) or webhook (system), only while `expiresAt > now`, `held`, and the payment is the booking's order | `services/rekhaPayment.service.js:161-167` |
| `pending_payment` -> `expired` | expiry worker when `expiresAt <= now` | `services/rekhaBookingExpiry.service.js:27-33` |
| `pending_payment` -> `expired` | package flow reservation failure (`SLOT_FULL` etc., `compensating`) | `controllers/rekhaBooking.controller.js:325-336` |
| `pending_payment`/`confirmed` -> `cancelled` | `POST /bookings/:id/cancel` (Patient) when `visitStatus` is `unassigned|assigned|null` | `services/rekhaRefund.service.js:119-125` |
| `confirmed` -> `unfulfilled` | 3 helper offers expired/declined (system) | `services/rekhaAssignmentOffer.service.js:65-81` |

`service_ended` and `closed` do not change `status`; it stays `confirmed` for the whole visit and afterwards.

### 3.2 `visitStatus` (`constants/rekha.js:23-37`)
`unassigned, assigned, on_the_way, met_patient, checked_in, at_hospital, in_queue, in_progress, test_done, leaving, service_ended, completed, closed`

| To | From (allowed) | Actor / endpoint | Source |
|---|---|---|---|
| `unassigned` | initial; also after helper cancel-accepted | system / Helper `cancel-accepted` | `models/RekhaBooking.js:111`, `services/rekhaVisit.service.js:335-337` |
| `assigned` | `unassigned` | Helper accept offer | `services/rekhaVisit.service.js:58-62` |
| `on_the_way` | `assigned` | Helper `visit-status` | `:148` |
| `met_patient` | `assigned, on_the_way, checked_in` | Helper (starts timer + insurance ON, records travelLog) | `:149, 187-203` |
| `checked_in` | `assigned, on_the_way` | Helper `meeting-code` (4-digit code, max 5 attempts) | `:86-123` |
| `at_hospital` | `met_patient, checked_in, in_progress` | Helper | `:150` |
| `in_queue` | `at_hospital, met_patient, in_progress` | Helper | `:151` |
| `in_progress` | `checked_in` (and requires a verified meeting code) | Helper (legacy) | `:125-139` |
| `test_done` | `in_queue, at_hospital, in_progress` | Helper | `:152` |
| `leaving` | `test_done, in_queue, at_hospital, in_progress` | Helper | `:153` |
| `service_ended` | `leaving, test_done, at_hospital, met_patient, in_progress` | Helper (timer stops, insurance OFF, `finalBill` computed) | `:154, 205-242` |
| `completed` | `in_progress` | Helper (legacy) | `:125` |
| `closed` | any, when a balance is due and `finalBill.computedAt` exists | **Patient `settle-balance`** | `controllers/rekhaOperations.controller.js:78-84` |

Patient-visible gaps: no patient endpoint sets any visit status except `closed`. `visitStatus` can be `null` on very old rows (the cancel filter and the helper projection tolerate it). The `visit-status` endpoint `status` values accepted from the helper: `on_the_way, met_patient, at_hospital, in_queue, test_done, leaving, service_ended, in_progress, completed` (`controllers/rekhaAssignment.controller.js:145, 164`); `assigned`, `checked_in`, `closed` are never accepted through that endpoint.

### 3.3 `payment.state` and `captureState`
- `state`: `order_pending` (row created) -> `order_created` (Razorpay order stored) -> `authorized` | `captured` | `failed`; later `refund_pending` -> `partially_refunded` | `refunded`; `reconciliation_required` (ambiguous order creation, also set by a sweeper when an order stays `order_pending` past `REKHA_PAYMENT_ORDER_LEASE_MS`, default 300000, range 30000..900000) (`models/RekhaPayment.js:53-54`, `services/rekhaPayment.service.js:17-20, 98-122, 281-284`). Payments are never deleted (`models/RekhaPayment.js:67-70`).
- `captureState`: `pending, authorized, captured, failed`.
- Refund operation `state`: `queued, submitting, provider_pending, unknown_reconcile, succeeded, failed`; refund reasons: `cancellation_early, cancellation_late, cancellation_before_lock, cancellation_after_lock, ops_emergency_waiver, fake_qr_refund_first, helper_no_show, paid_unfulfilled` (`services/rekhaRefund.service.js:17-26`, `models/RefundOperation.js:36`). Only the first four and `paid_unfulfilled` are reachable from patient or system flows I traced; the other reasons need admin tooling (**unverified** which admin endpoint, if any, queues them).

### 3.4 `assignmentState` (`models/RekhaBooking.js:104`)
`not_started | pending | offered | assigned | unfulfilled`
- `not_started` default.
- -> `pending`: payment capture (`services/rekhaPayment.service.js:164`), offer declined/expired (`services/rekhaAssignmentOffer.service.js:43-50, 116-119`), helper cancel-accepted (`services/rekhaVisit.service.js:337`).
- `pending` -> `offered`: assignment worker creates an offer (`:7-15` of the offer block, line ~146-155).
- `offered` -> `assigned`: helper accept (`:91-94`).
- `pending` -> `unfulfilled`: offers exhausted (`:65-81`).
- `assignmentOfferCount` is 0..3 and `activeAssignmentOffer`/`assignmentNextActionAt` are exposed by the booking GET (the 3-minute offer timer is therefore visible; useful for a "finding a Rekha" screen, `expiresAt`-style countdown from `assignmentNextActionAt` while `offered`).

### 3.5 `capacityReservationState` (`models/RekhaBooking.js:101`)
`reserving | held | compensating | releasing | released`. Hidden from patient responses (`controllers/rekhaBooking.controller.js:24-31, 357, 371`).
- Package flow: `reserving` (row saved, slots being reserved) -> `held` (`:317-320`); on failure -> `compensating` -> `released` (`:325-336`).
- Hourly flow: created directly as `held` (`:249`).
- `held` -> `releasing` -> `released` on expiry, cancel, unfulfilled (`services/rekhaBookingExpiry.service.js`, `services/rekhaRefund.service.js:124`).

### 3.6 Shifts (`models/RekhaShift.js:11-15`)
`status`: `scheduled | active | handover_pending | overlap_in_progress | handed_over | completed`
- row created `active` lazily (`services/rekhaShift.service.js:14-32`).
- `active` -> `handover_pending`: Patient `shifts/replacement` (`:37-83`).
- `handover_pending` -> `overlap_in_progress`: Helper (replacement) `POST /helpers/jobs/:id/shifts/start-overlap` (`routes/helper.routes.js:44`, `services/rekhaShift.service.js:88-134`).
- `active|handover_pending|overlap_in_progress` -> `handed_over`: `shifts/handover` by Patient (family confirmed) or Helper (after the 5-minute overlap) (`:144-240`).
- `scheduled` and `completed` are never written by the code I read (**unverified** whether other code uses them).
- Worker A is put on a 5 h break and offline (`:190-195`).

### 3.7 Other enums useful to the app
- `insurance.coverStatus`: `inactive | active | closed | claim_open` (`models/RekhaBooking.js:139`). Insurance is a sandbox: `REKHA_INSURER_PROVIDER` default `IRDAI-Group-Insurtech-Sandbox`, policy reference is generated locally, no insurer API (`services/rekhaInsurance.service.js:14-37`).
- `RekhaComplaint.status`: `open|investigating|resolved`; `RekhaInsuranceClaim.status`: `submitted|under_review|insurer_filed|settled|rejected`; `RekhaEmergencyIncident.status`: `active|ops_coordinating|ambulance_dispatched|resolved`; `RekhaRating.direction`: `booker_to_helper|helper_to_family`.

---------------------------------------------------------------------------------------------------

## 4. Socket.io

Server: `sockets/index.js` (initialised in `server.js:217`). Default namespace `/` only; no custom namespaces. Client: `socket.io-client` v4 (already in `package.json`; app helper in `src/services/api/useAccountChanges.ts`).

- URL: same host as the API without `/api` (the existing hook uses `env.apiBaseUrl.replace(/\/api$/, "")`).
- Transport: unrestricted; CORS callback only affects browsers (`!origin` is allowed, `sockets/index.js:10-12`), so native apps connect.
- Auth: token in `socket.handshake.auth.token` or `query.token` (`:32`), validated with `attachActorFromToken` (same JWTs as REST). **An invalid or missing token does not reject the connection**; it only leaves `authenticatedUserId = null` (`:33-50`). Unauthenticated sockets simply cannot join rooms. The token is only checked at connect; a later refresh needs a reconnect (the existing hook does this).
- Rooms:
  - `join` event with the user id string: allowed only when it equals the authenticated user id (`:60-77`). Joins room `<userId>`. (Note: the id emitted is `actor.user._id`, i.e. the **User** id, the same id used in `booking.bookedBy`.)
  - `join_rekha_booking` with a 24-hex booking id: joins `rekha:booking:<bookingId>` for any authenticated user, **with no check that the user belongs to the booking** (`:80-84`, see section 6).
  - `leave_rekha_booking` leaves it (`:86-89`).
  - `join_ops_rekha`: Admin only, room `ops:rekha` (`:92-96`).
- The server accepts no other client-to-server events. Chat sending is HTTP only (`POST /chat`), there is no socket chat event (`sockets/chat.socket.js` and `appointment.socket.js` are empty files, 0 bytes).

Server-to-client events relevant to a patient (emitter `emitRekhaEvent` sends to the booking room, to each listed user room, and to `ops:rekha`; `services/rekhaNotification.service.js:24-35`). Payloads are the raw objects shown; there is no envelope and no timestamp field except where listed:

| Event | When | Recipients (user rooms) | Payload | Source |
|---|---|---|---|---|
| `rekha:status_update` | every helper `visit-status` change (`on_the_way, met_patient, at_hospital, in_queue, test_done, leaving, service_ended`) | `bookedBy` + booking room | `{ bookingId, step, label, occurredAt (ISO), gps, insurance, travelLog, tripTimer, finalBill }` | `services/rekhaVisit.service.js:261-271`, `services/rekhaNotification.service.js:53-75` |
| `rekha:location_update` | helper location push | `bookedBy` + booking room | `{ bookingId, lat, lng, updatedAt (ISO) }` | `services/rekhaVisit.service.js:290-296` |
| `rekha:chat_message` | any chat POST | `bookedBy` + assigned helper's user + booking room | the full `RekhaChatMessage` | `services/rekhaChat.service.js:120-126` |
| `rekha:qr_updated` | qr-action | `bookedBy` (+ helper for approve/reject/flag) + booking room | `attach_receipt`: the message; others: `{ message, complaint }` | `services/rekhaChat.service.js:150, 188-194` |
| `rekha:emergency_alert` | emergency POST | `bookedBy` + helper user + booking room | `{ incident, call108Reminder }` | `services/rekhaEmergency.service.js:63-72` |
| `rekha:emergency_updated` | admin updates incident | booking room only | the incident | `services/rekhaEmergency.service.js:109-114` |
| `rekha:worker_cancelled` | helper cancels after accepting | `bookedBy` + booking room | `{ bookingId, withinFreeWindow, penaltyPaise, message }` (the penalty amount is exposed to the family) | `services/rekhaVisit.service.js:366-377` |
| `rekha:shift_replacement_selected` | replacement chosen | `bookedBy` + replacement's user + booking room | `{ bookingId, shiftId, replacementHelperId, message }` | `services/rekhaShift.service.js:69-80` |
| `rekha:handover_overlap_started` | replacement starts overlap | booking room only | `{ bookingId, shiftId, overlapStartedAt, minOverlapEndsAt }` | `services/rekhaShift.service.js:121-131` |
| `rekha:shift_handed_over` | handover complete | `bookedBy` + booking room | `{ bookingId, previousShift, nextShift, workerABreakUntil }` | `services/rekhaShift.service.js:226-238` |
| `notification` | generic helper `sendRealTimeNotification(userId, message)` | user room | `{ message, timestamp }`; not emitted by any Rekha code I found | `sockets/notification.socket.js:11-17` |

Events that do NOT exist (grep of `emit` and `rekha:`): no event for payment confirmed, booking confirmed, booking expired, booking cancelled, helper assigned or accepted, meeting code generated, `finalBill` computed (only inside `rekha:status_update` for `service_ended`), refund progress, settle-balance, complaint/claim updates, rating. Assignment and payment confirmation must therefore be **polled** (`GET /bookings/:id` and `payment-status`); the web does the same and has no socket client for Rekha (grep of `rekha:` and `join_rekha_booking` in `FE/` finds only unrelated hits).

Family users with only `canTrack` do not get user-room events (only `bookedBy` and the helper are targeted); they must join `rekha:booking:<id>` themselves. Only the booker gets personal events.

---------------------------------------------------------------------------------------------------

## 5. File and location contracts

| Use | Endpoint | Field / format | Limits | Result | Source |
|---|---|---|---|---|---|
| Visit photo to Vault | `POST /api/rekha/bookings/:id/visit-photos` | multipart field `photo`; extra text `caption`, `notes`; Content-Type from the part must be `image/jpeg` or `image/png` | 15 MB (`VAULT_MAX_FILE_SIZE_BYTES`), memory buffer | Vault record, not on ABHA; fetched later via `GET /api/vault/records` and `GET /api/vault/records/:id/download` -> `{ downloadUrl, expiresIn:300 }` (5-minute signed URL; `?inline=true` optional) | `routes/rekha.routes.js:45-48`, `controllers/rekhaOperations.controller.js:650-668`, `constants/vault.js:21-29`, `controllers/vault.controller.js:534-565` |
| Generic file upload (report-collection signed authorisation, ID document, chat attachment) | `POST /api/upload` | multipart field `file` | 10 MB; PDF, JPEG or PNG with extension and magic-byte check | `{ message, url }` Cloudinary URL | `routes/upload.routes.js:9-19`, `middleware/cloudinaryUploadStorage.js:7-10, 216-218` |
| Report pickup authorisation | none dedicated | booking body takes **URL strings or a note**: `reportAuthorization.signedAuthNote/signedAuthUrl/idDocUrl` (each <=500 chars) | note or URL mandatory (`:121-126`) | stored with `uploadedAt`; `verifiedByOps` default false | `controllers/rekhaBooking.controller.js:233-238` |
| Chat attachment | `POST /chat` with `attachmentUrl`, `attachmentName`, `attachmentMimeType` | URL string only | url <=500 | rendered as a link by the web | `services/rekhaChat.service.js:107-118` |
| Worker photo / documents | `photoUrl` on the helper card (string) | none | none | public card only; KYC documents are never returned (`-documents -privateAddress`) | `controllers/helper.controller.js:6-33` |

Signed URL behaviour: only Vault downloads are signed (5 min). Cloudinary upload URLs and chat/receipt URLs are returned as stored with no signing or expiry in the code read. The Android app's chat view only opens `https://` attachment URLs, which matches this.

Geo fields:
- Booking addresses `pickupAddress`, `dropAddress`: `{ text, locality, lat, lng }` (lat/lng nullable). They are stored but not used for any matching or routing.
- Hospital location is GeoJSON `{ type:'Point', coordinates:[lng, lat] }` (longitude first), optional, with a 2dsphere index but no geo-query endpoint (`models/Hospital.js:20-27, 66`).
- Helper GPS: `{ lat, lng }` (`lat -90..90`, `lng -180..180`) pushed by the helper (`services/rekhaVisit.service.js:277-279`).
- Emergency `gps: { lat, lng }`; if absent it falls back to `tripTimer.lastKnownGps` (`services/rekhaEmergency.service.js:32-34`). Only a finite number pair is accepted; there is no range validation on the incoming emergency GPS (the VisitStep schema does constrain -90..90 and -180..180, so an out-of-range value produces a 500; **unverified** order of writes).
- Timezone: `offsetMinutes` is a plain integer minutes east of UTC (+330 for IST). `date` + `slotStart` are hospital-local wall time; the app must send the offset (hourly default 330).

---------------------------------------------------------------------------------------------------

## 6. Gaps, limitations and risks

Marker: **BLOCKER** = the Android app cannot complete the feature without it; **BACKEND** = needs a backend change for correct behaviour; **NOTE** = awareness only.

| # | Finding | Marker | Evidence |
|---|---|---|---|
| 1 | Booking confirmation requires the Razorpay Checkout flow on the client (`keyId` + order id, then `verify` with three signed fields). The app has no Razorpay SDK, so no booking can ever become `confirmed` from the app. The backend webhook cannot help without a payment being made | **BLOCKER (client)** | `services/rekhaPayment.service.js:125-136`; Android `RekhaPaymentScreen.tsx:31-35` |
| 2 | Razorpay must be configured server-side with live-looking `rzp_test_`/`rzp_live_` credentials; `RAZORPAY_MOCK=true` or placeholder text returns 503 `REKHA_PAYMENT_PROVIDER_NOT_READY` for every order. Also needs a MongoDB replica set and the payment migration (`npm run migrate:rekha-payment-foundation`) | **BLOCKER (environment)** | `services/rekhaRazorpay.service.js:5-13`, `services/paymentDatabaseReadiness.service.js:96-103` |
| 3 | `settle-balance` marks the balance paid and closes the booking **without charging** and without any provider record; balance-stage payments are not implemented. There is also no way to pay a balance with Razorpay. Real balance collection needs a new `balance` order endpoint | **BACKEND (money correctness)** | `controllers/rekhaOperations.controller.js:71-94`; `models/RekhaPayment.js:40` unused |
| 4 | Over-payment `finalBill.refundDuePaise` is computed but no refund is ever queued | **BACKEND** | `services/rekhaPricing.service.js:218`; no other reader |
| 5 | `settle-balance` returns the whole booking document (idempotency key, hashes excluded by `select:false` default but internal fields like `assignmentRequestId`, `reservedSlotKeys`, `capacityReservationState` are included) and only closes when `balanceDuePaise > 0`. Bookings with no balance never reach `closed`, so the "closed" step and any UI keyed on it never fire | **BACKEND** | `controllers/rekhaOperations.controller.js:78-92` |
| 6 | Refunds ARE executed server-side (Razorpay refund API via a 5-second worker), contrary to a "refunds not executed" assumption. They only cover captured upfront payments and depend on the worker running and `RAZORPAY_*` keys. No patient endpoint lists refunds; progress is visible only as `payment-status.payments[].state/refundedAmountPaise` | **NOTE** | `services/rekhaRefund.service.js:396, 465`; `server.js:68`; `services/rekhaPayment.service.js:263-268` |
| 7 | The 10-minute hold is a payment window only for hourly bookings (no slot inventory). Booking in the past is allowed by the hourly flow, but assignment will refuse a visit whose start is not in the future, so the booking would end `unfulfilled` and be refunded after about 9 minutes of offers | **BACKEND** | `controllers/rekhaBooking.controller.js:184-193`; `controllers/rekhaAssignment.controller.js:87-88`; `services/rekhaAssignmentOffer.service.js:78-79` |
| 8 | `bookingMode:'instant'` sets `lockTimeAt = now` but there is no "start now" semantics: the client must still send a future `date` + `slotStart`. An `instant` booking whose `slotStart` is the current minute will fail helper acceptance. Android sends the typed time as is. Correct instant UX is **unverified** and probably needs a backend rule or a client rule (for example start = now + offer window) | **BACKEND / NOTE** | `controllers/rekhaBooking.controller.js:206-208`; `services/rekhaAssignmentOffer.service.js:78-79` |
| 9 | Authorization holes: `POST /shifts/replacement` and `POST /shifts/handover` never check that the caller belongs to the booking (any active Patient, or any Helper/Admin for handover, can act on any booking id). `join_rekha_booking` lets any authenticated socket subscribe to any booking room, receiving chat, GPS and emergency payloads | **BACKEND (security)** | `controllers/rekhaOperations.controller.js:232-267`, `services/rekhaShift.service.js:37-83, 144-165`; `sockets/index.js:80-84` |
| 10 | `canTrack`-only family can write patient data: sync-abha (creates `MedicalRecord`s), visit photos (writes to the patient's Vault), insurance claims, emergency, rate. Likely intended permission is `canBook` or `canView` | **BACKEND (policy)** | `services/rekhaChat.service.js:49-55` |
| 11 | Chat validation is missing: invalid `messageType`, over-length text or missing text produce 500 (Mongoose ValidationError) rather than 400; complaints with a bad `category` also 500; empty chat messages are accepted | **BACKEND** | `controllers/rekhaOperations.controller.js:184-199, 352-372`; `services/rekhaChat.service.js:107-118` |
| 12 | Chat has no pagination (hard 300 messages, oldest first), no unread/`since` filter, no read receipts, no push. Realtime for chat is socket-only (`rekha:chat_message` to `bookedBy` and helper) and there is no push notification (FCM/Expo) integration in the Rekha code | **BACKEND** | `services/rekhaChat.service.js:60-63, 120-126` |
| 13 | No endpoint for a patient to upload a chat attachment or report-collection document except the generic `/api/upload` (10 MB PDF/JPEG/PNG, Cloudinary URL, no per-booking access control). The booking body and the chat take URLs only | **NOTE** | `routes/upload.routes.js:9-19`, `controllers/rekhaBooking.controller.js:121-126` |
| 14 | `sync-abha` does not call ABDM; it flips a flag and writes `MedicalRecord`s without `fileKey`, so they probably do not show in the Vault list. Rekha-origin records are by design not shareable to ABHA (`ABDM_FHIR_MAP.rekha.shareable:false`) | **BACKEND / NOTE** | `controllers/rekhaOperations.controller.js:97-174`; `controllers/vault.controller.js:450-453`; `constants/vault.js:19` |
| 15 | Masked call is a stub (static or env bridge number, random PIN, no provider); a real call cannot be placed through it | **BACKEND** | `services/rekhaChat.service.js:203-227` |
| 16 | QR approve does not pay anything (family pays the hospital QR outside the app) and there is no status guard on approve/reject/flag, and no `paidReference` validation | **NOTE / BACKEND** | `services/rekhaChat.service.js:159-185` |
| 17 | Insurance is a sandbox (local policy reference, no insurer integration); claims are accepted into a table only; the patient cannot list claim or complaint status | **NOTE** | `services/rekhaInsurance.service.js:14-37`; `controllers/rekhaOperations.controller.js:429-454` |
| 18 | Assignment ignores `isOnline`, location, and `approvedServices` (except the booker's `selectedHelper` is checked only at booking time). Workers discovery (`/workers`) filters differently from actual assignment, so "available now" in discovery does not mean the helper receives the offer | **NOTE / BACKEND** | `services/rekhaAssignmentOffer.service.js:48-58`; `controllers/helper.controller.js:138-190` |
| 19 | No location history or ETA endpoint; only `lastKnownGps` on the booking and the `rekha:location_update` socket event. There is no patient-callable "share my live location" endpoint either | **BACKEND (if wanted)** | `services/rekhaVisit.service.js:276-299` |
| 20 | Hospitals list has only `search`; no geo ("nearby"), department, or pagination filters even though a 2dsphere index and department text index exist. The Android search is client-side | **BACKEND (if wanted)** | `controllers/hospital.controller.js:47-57`; `models/Hospital.js:66-67` |
| 21 | Payments and `payment-status` work for the booker only. A family member with `canBook` can create bookings the family member cannot then pay for or see payment state of (404 on payment routes)... the booking creator is the family member, so actually the creator IS the booker; but a patient cannot pay for a booking a relative created. The web states this explicitly | **NOTE** | `services/rekhaPayment.service.js:62, 264`; `FE/RekhaBookingDetailsPage.jsx` (message on 404) |
| 22 | The booking list is unpaginated and includes all of the patient's statuses (including `expired`/`cancelled`). `GET /rekha/bookings` also returns `finalBill` worker economics (`platformFeePaise`, `workerGrossPaise`, `workerNetPaise`) and `tripTimer` internals to the patient | **NOTE** | `controllers/rekhaBooking.controller.js:353-364`; `models/RekhaBooking.js:172-174` |
| 23 | Idempotency: changing addresses, travel mode, add-ons or `reportAuthorization` with the same key returns the earlier booking unchanged (not in the fingerprint). A completed or expired key returns 409 forever; the web resets its key on any 409, the Android helper does not | **NOTE / client fix** | `controllers/rekhaBooking.controller.js:147-168`; `FE/RekhaBookingPage.jsx:176-178`; Android `rekhaService.ts:124-131` |
| 24 | No worker "ETA to hospital", no "worker arrived at home" event other than `met_patient`/`on_the_way` statuses; the patient's meeting code is a 4-digit number with 10,000 values and 5 attempts per booking, lockable only by ops (HTTP 429) | **NOTE** | `services/rekhaMeetingCode.service.js:17`; `services/rekhaVisit.service.js:94-96` |
| 25 | Required server env for the Rekha feature set: `REKHA_MEETING_CODE_SECRET` (>=32 bytes, else assignment offers and meeting codes fail with `MEETING_CODE_NOT_CONFIGURED`, 503 for helpers) and Razorpay variables | **BLOCKER (environment)** | `services/rekhaMeetingCode.service.js:3-8`; `controllers/rekhaAssignment.controller.js:61` |
| 26 | The `/api/rekha/payments/webhook` path must be reachable by Razorpay with `RAZORPAY_WEBHOOK_SECRET`; without it a payment captured but never verified by the app is only reconciled when the app calls `verify` | **NOTE (environment)** | `server.js:187`; `services/rekhaRazorpay.service.js:15-19` |

## 7. Existing Android Rekha implementation (read only, `src/features/rekha/**`)

Files: `services/rekhaService.ts` (269 lines), `hooks/rekhaHooks.ts`, `store/bookingStore.ts`, `validation/rekhaValidation.ts`, `types/rekhaTypes.ts`, screens `BookRekhaScreen`, `RekhaHourlyBookingScreen`, `HospitalsScreen`, `RekhaPaymentScreen`, `RekhaTrackingScreen`, `RekhaVisitActionsScreen`, `RekhaBookingsScreen`, `RekhaRatingScreen`; plus `src/features/home/services/patientDashboardService.ts` (`rekhaVisits`, lines 202-222). The apiClient base URL is `env.apiBaseUrl` which includes `/api` (`useAccountChanges.ts` strips `/api` for the socket URL).

### 7.1 Wired to real endpoints
| Screen / function | Endpoint | Notes |
|---|---|---|
| `rekhaService.hospitals` | `GET /hospitals` | parses only `half_day/full_day` durations, enabled departments |
| `rekhaService.pricing` | `GET /rekha/pricing` | reads only `REKHA_HALF`/`REKHA_FULL` |
| `rekhaService.patients` | `GET /rekha/patients` | uses `_id, name, age` |
| `rekhaService.slots` | `GET /rekha/slots` | maps `start, end, offsetMinutes, offsetLabel, remainingCapacity` (all exist) |
| `rekhaService.createBooking` (package) | `POST /rekha/bookings` + `Idempotency-Key` | body `patientId,hospitalId,department,date,slotStart,duration,offsetMinutes,notes,pickupAddress{text},dropAddress{text},preferredTravelMode`. All keys are valid under `unknown(false)` |
| `rekhaService.createHourly` | `POST /rekha/bookings` + `Idempotency-Key` with `duration:'hourly'` | body is `RekhaHourlyBooking` plus duration; keys valid |
| `rekhaService.estimateHourly` | `POST /rekha/pricing/estimate` | sends `date, slotStart, offsetMinutes:330, expectedHours, serviceType` |
| `rekhaService.workers` | `GET /rekha/workers` | used for worker pick and for shift-replacement candidates (`excludeHelperId`) |
| `bookings()/booking(id)` | `GET /rekha/bookings`, `/:id` | |
| `cancel` | `POST /rekha/bookings/:id/cancel` | no handling of the 409 `INSTANT_BOOKING_NO_CANCEL` code (generic error string only) |
| `timeline` | `GET /rekha/bookings/:id/timeline` | uses `visitStatus, steps, finalBill, ratings, hasActiveEmergency` |
| `meetingCode` | `GET /rekha/bookings/:id/meeting-code` | any error maps to `null` |
| `paymentStatus` | `GET /rekha/bookings/:id/payment-status` | only to show state rows |
| `rate` | `POST /rekha/bookings/:id/ratings` | `{ stars, tags[0..8], comment? }` correct |
| `RekhaVisitActionsScreen` | `GET/POST /chat` (text only), `qr-action` (`reject`, `flag_fake_qr` only), `complaints`, `emergency`, `shifts/replacement`, `shifts/handover { familyConfirmedArrival:true }` | all bodies match the backend; complaint categories match the model enum (`fake_qr, off_app_deal, late_arrival, misconduct, billing_dispute, other`) |
| `patientDashboardService.rekhaVisits` | `GET /rekha/bookings` | fields used: `_id, helper.name, helper.ratingAvg, hospital.name, department, date, slotStart, slotOffsetMinutes, status, visitStatus`. All present in `publicBooking` output. It does not filter by status, so `expired`/`cancelled`/`pending_payment` rows are returned to the home screen (**unverified** whether the dashboard hook filters) |

### 7.2 Stubs, missing, and bugs
| # | Item | Detail |
|---|---|---|
| A1 | **No payment** | `RekhaPaymentScreen.pay()` only shows an alert; `payment-orders` and `payments/verify` are never called; no Razorpay SDK in `package.json` (grep shows only `expo-document-picker`, `expo-image-picker`, `expo-location`, `socket.io-client`). Bookings can only be confirmed from the website. The screen also tells the user to pay on the website |
| A2 | **No Idempotency-Key for payment-orders** | not implemented (needed per booking, see 2.4) |
| A3 | **Idempotency key never reset** | `rekhaService.ts:124-131` keeps one module-level `lastAttempt`; after a 409 (`already completed or expired`) the same body keeps the same key and 409s until the body changes. Web resets on 409 (`FE/RekhaBookingPage.jsx:178`). Also a retry after a lost response is handled only because the body is identical, which is correct |
| A4 | **202 handling** | package-flow `202 { booking, retryAfterMs }` (booking still `reserving`) is treated as success; `expiresAt` is missing in that response, and the payment screen then shows no hold time. Web retries until `expiresAt` appears (`FE/RekhaBookingPage.jsx:174-177`) |
| A5 | **Cancel error** | 409 `INSTANT_BOOKING_NO_CANCEL` and the 404 "visit already started" are both shown generically; the `code` field is not read |
| A6 | **Hourly form details** | hard-codes `offsetMinutes: 330` and an IST parse; ignores hospital timezone (the backend takes the offset as supplied). No `addons`, no `lockTimeAt`, no `idDocUrl` upload (URL text fields only), no past-date guard (the backend accepts past dates) |
| A7 | **Package vs hourly** | `BookRekhaScreen` books half/full-day packages whose flat price comes from `GET /rekha/pricing`; hourly is a separate screen. The package flow reserves real slot inventory and uses the hospital `visitDurations`, hourly does not |
| A8 | **Meeting code poll** | `useRekhaMeetingCode` polls every 30 s while a helper exists and the visit is not ended; fine, but all errors (including 503 and network) become "no code" |
| A9 | **Final bill / settle** | `RekhaVisitActionsScreen` and the rating screen only display the final bill; `settle-balance` is not called. With the backend as it is that is deliberate and safe (it would not charge), but `closed` is then never reached |
| A10 | **ABHA sync, visit photos, insurance claim, masked call, location map** | not implemented (text on screen says unavailable). `expo-image-picker`, `expo-document-picker`, `expo-location` are installed but unused here |
| A11 | **Realtime** | no Rekha screen subscribes to the socket. All data refreshes by React Query polling at `LIVE_REFRESH_MS = 30000` (booking, timeline, code, payment), chat at 15 s (`RekhaVisitActionsScreen.tsx:46`). `useAccountChanges` exists (`join` only) but is not used for Rekha, and it does not call `join_rekha_booking` |
| A12 | **QR approve** | deliberately absent (the web "Approve & Pay Directly" is just a status update in the backend). If wanted, `approve` + `paidReference` can be offered after the family pays in their UPI app |
| A13 | **Tracking steps** | `ORDER`/`LABELS` include `closed`, `completed`, `in_progress`, but a typical visit never records `in_progress`/`completed` (modern flow skips them) and `closed` only via `settle-balance` when balance due; the "Bill, records and rating" step can therefore stay `todo` forever |
| A14 | **Rating screen unlock** | rating is offered when `visitStatus` is in `ENDED` (`service_ended|completed|closed`), correct; the backend would also accept a rating any time a helper is assigned |
| A15 | **Family-access UI** | none in the app; the app can only book for patients returned by `/rekha/patients` (own plus `canBook` grants), and cannot create grants. Payments by non-booker family are blocked server-side |
| A16 | **Helper card typing** | `RekhaWorker { id, name, locality?, ratingAvg? }` is fine versus `toPublicWorkerCard`; photo, languages, `approvedServices`, `isOnline`, `onMandatoryBreak` are available but unused |
| A17 | **Dashboard** | `rekhaVisits` returns every booking and `helperName` is `''` until assigned; `startsAt` is computed correctly from `date + slotStart - slotOffsetMinutes` |

---------------------------------------------------------------------------------------------------

## 8. Things that could not be verified

1. Live behaviour: nothing was run against a server or database. All behaviour is from source reading (plus one local Joi unknown-key check).
2. Whether `RekhaPayment.state` moves to `refund_pending/partially_refunded/refunded` on refund success (only part of `finalize` in `services/rekhaRefund.service.js:243-` was read).
3. Which admin endpoint, if any, queues refunds with reasons `helper_no_show`, `ops_emergency_waiver` and `fake_qr_refund_first`.
4. Whether `ingestBufferToVault` enforces Vault plan, consent or quota for `source:'rekha'` (read only lines 1-120 of `services/vaultIngest.service.js`).
5. HTTP status for a multer file-size error on `visit-photos` (route has no multer error mapper; depends on the global `error.middleware.js`).
6. Whether Cloudinary delivery for `POST /api/upload` URLs is public or authenticated in the deployed account.
7. Whether the Android home dashboard filters out non-active Rekha bookings (hook code beyond `patientDashboardService` not read).
8. Which Razorpay checkout library is appropriate for Expo SDK 54 (not a backend matter).
9. Whether anything creates a first `RekhaShift` or alerts at 8 h without the patient choosing a replacement.
10. Whether the package-flow bookings with `serviceType` other than `hospital_visit` and no `hospitalId` behave correctly (the controller calls `new ObjectId(req.body.hospitalId)`, which would generate a random id for `undefined`; edge case not exercised).
11. Intended business behaviour of hourly-rate final bills on package bookings (section 2.9).
12. Any push-notification infrastructure for Rekha (none found in the Rekha code; not searched across the whole repo beyond `rekha:` events and `volunteerPush`).
