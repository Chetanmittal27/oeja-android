# Oeja Rekha: Patient integration report

Date: 2026-12-07. Companion to `REKHA_API_MAPPING.md` (verified backend contract; section 7 there describes the Android code *before* this work).

**Verification level, read this first.** Everything below was checked by reading source, `npx tsc --noEmit` (clean apart from one pre-existing error in `src/features/doctor/screens/DoctorSchedulePanel.tsx`) and `npx expo export --platform android` (bundles, 5.24 MB). **Nothing was run against a live backend, in a browser against these screens, or on a device.** No Razorpay, ABDM, OejaScan, telephony or worker/ops flows were exercised.

## 1. Problems in the previous Android implementation
- Hard-coded demo data (Ramesh, Pooja, prices, hospitals, dates) on every Rekha screen.
- `RekhaPaymentScreen.pay()` was only an alert; no payment order, no verification.
- The booking idempotency key was never reset after a 409 (the web resets it); the 202 "reserving" answer was not retried.
- Hourly bookings hard-coded a UTC offset of 330 and allowed past dates.
- Cancel ignored the backend `code` (instant-booking lock).
- No booking list, details, meeting code, timeline, chat, QR, handover, emergency, bill, reports, complaints.
- The Rekha tab opened the booking form directly; no landing screen.

## 2. Screens (all under `src/features/rekha/screens/`)
| Screen | Route | State |
|---|---|---|
| Rekha landing | `RekhaHome` | new |
| Booking wizard (service/mode, patient, where & when, details, review) | `BookRekha` | rewritten |
| Hospital search | `Hospitals` | rewritten |
| Payment | `RekhaPayment {bookingId}` | rewritten |
| Confirmation | `RekhaConfirmation {bookingId}` | new |
| My bookings (Active / Upcoming / Completed / Cancelled) | `RekhaBookings` | rewritten |
| Booking details (worker, meeting code, cancel, actions) | `RekhaBookingDetails {bookingId}` | new |
| Live tracking | `RekhaTracking {bookingId?}` | rewritten |
| Chat + masked call | `RekhaChat` | new |
| QR payment approval | `RekhaQr` | new |
| Long-visit handover | `RekhaHandover` | new |
| Visit emergency | `RekhaEmergency` | new |
| Final bill | `RekhaBill` | new |
| Reports / Vault / visit photos | `RekhaReports` | new |
| Rating | `RekhaRating` | rewritten |
| Complaint | `RekhaComplaint` | new |
| Hourly booking | `RekhaHourlyBooking` | now a redirect into the unified wizard |
Removed: `RekhaVisitActionsScreen` (duplicated the new chat/QR/handover/emergency/complaint screens, nothing linked to it), `useFamilyStore` demo store. Home "Book Rekha" and the Rekha tab now open `RekhaHome`.

Structure: `services/` (rekhaService, rekhaBookingsService, rekhaVisitService; runtime-checked parsers), `hooks/` (React Query, keys under `["rekha", uid, ...]`), `store/bookingStore.ts` (wizard state, persisted idempotency key), `payment/` (checkout adapter + state machine), `validation/`, `components/{booking,bookings,tracking,visit}/`.

## 3. Real backend integrations
Pricing, slots, workers, bookable patients, hospitals (`?search`), create booking (Joi-exact body, `Idempotency-Key`), list/get booking, cancel, payment order / verify / status, meeting code, timeline, chat get/post, masked call, QR action, shifts (replacement/handover), emergency, ratings, complaints, visit-photo upload, sync-abha, `POST /upload` for report-collection documents. Exact paths, bodies and sources: `REKHA_API_MAPPING.md` section 2.

Behaviour worth knowing:
- Prices only from the backend; package prices from `/pricing`, hourly from `/pricing/estimate`. Slots and price are re-fetched right before create; a changed price blocks creation until re-confirmed.
- Create key persisted and reused for an identical body; 202 retried up to 6x; 409 resets the key; double taps ignored. Payment-order key stored per booking. A "pending booking" banner offers Continue/Cancel so editing a booking cannot silently create a duplicate.
- Hold countdown from server `expiresAt`. Success is shown only when the backend reports `confirmed`. "Paid but no response" is recovered by polling `payment-status`.
- Meeting code: fetched only for a confirmed, assigned booking in `assigned`/`on_the_way`; hidden until tapped, hidden on background, not cached (`gcTime: 0`), never logged or generated locally.
- Worker location only from `tripTimer.lastKnownGps` with last-updated and stale (>5 min) states. No routes, ETAs or frontend progress timers.
- Real-time = **polling** (booking/timeline 12 s while focused and foregrounded, chat 15 s). `socket.io-client` already exists in `package.json` (used by `useAccountChanges`); `useLiveVisit` exposes one `refreshNow()` entry point for a future socket source. Not wired because `join_rekha_booking` has no ownership check on the server and the brief asked for polling where unsure.

## 4. Mock functionality removed
All demo bookings, workers, hospitals, prices, family members, fake payment alert, fake timeline, hard-coded 330 offset. `grep` for Ramesh / Sunita / Pooja / demoRekha / literal ₹ amounts / hex colours in `src/features/rekha` returns nothing.

## 5. Preserved
Login, registration, AskDoc/chat, OejaScan, Doctor/Partner/Admin dashboards, Vault and ABHA screens were not changed (the Home screen and Vault wiring from the earlier task are as described in the previous report).

## 6. Security and privacy
Patient-role queries only, keyed by user id; cache cleared on sign-out (`onSessionReset`). Family permissions follow the backend (`canBook` to book/cancel, `canTrack` to view); the app does not widen them. Only `https://` URLs are opened or previewed. Nothing logs responses, tokens, meeting codes, phone numbers or payment data. Private phone numbers are never shown; the masked-call bridge number and PIN are shown only when returned, labelled sandbox. Razorpay secrets never touch the app (only the order's public `keyId`).

## 7. Deliberately not built (and why)
- **Settle remaining balance:** the backend marks it paid and closes the visit without charging. The bill screen states the balance is not collected in the app.
- **Receipt/invoice download:** no endpoint.
- **Insurance claims:** sandbox contract and a family `canTrack` write hole.
- **OejaScan queue:** the backend only stores a boolean.
- **Chat attachment upload by patient:** the web does not do it either.
- **Pagination for bookings:** `GET /rekha/bookings` has no page/limit.
- **Complaint status:** no patient read endpoint.
- **QR approval as a transfer:** approve only records a reference; the UI says Oeja makes no transfer.

## 8. Blockers
1. **Android payments.** Razorpay Checkout works on Expo Web only (loads `checkout.js`). On Android the Pay button is disabled with an honest message: no native Razorpay SDK is installed. Needs your approval to add one (e.g. `react-native-razorpay`, requires an EAS dev client; it will not run in Expo Go).
2. **Server Razorpay config.** Needs real `rzp_test_`/`rzp_live_` keys (mock/placeholder keys return 503 `REKHA_PAYMENT_PROVIDER_NOT_READY`, which the app shows as a clear message), a MongoDB replica set, the payment migration, and `REKHA_MEETING_CODE_SECRET` of at least 32 bytes.
3. Booking cannot reach `confirmed` without a captured payment, so every post-payment screen (meeting code, tracking, chat, bill, reports) is untested until 1 and 2 are resolved and a worker account accepts the booking.

## 9. Backend changes recommended (none were made; need your approval)
- `POST /shifts/replacement`, `/shifts/handover`, `join_rekha_booking`: add booking-ownership checks.
- Family `canTrack`-only users can write to the patient's Vault and file claims: require `canBook`/`canView` as appropriate.
- Chat and complaint validation errors return HTTP 500: return 400.
- `POST /upload` returns public-style Cloudinary URLs for ID and authorisation documents; use signed/authenticated delivery.
- Idempotency fingerprint ignores addresses, add-ons, travel mode and authorisation fields.
- `settle-balance` charges nothing; no balance payment order exists; `refundDuePaise` is never refunded.
- `payment-status` is booker-only, so family users get 404 (the app hides the section).
- Socket events for payment confirmed, worker assigned, booking expired/cancelled do not exist.
- Booking has no patient name and no human-readable reference (the app shows `REK-` plus the last 8 characters of the id).
- `sync-abha` makes no ABDM call and its records probably do not appear in `GET /vault/records`.
- Assignment ignores `isOnline`, location and `approvedServices`; instant and past-dated hourly bookings end `unfulfilled`.
- Unverified list: `REKHA_API_MAPPING.md` section 8.

## 10. Manual testing
1. `.env` has `EXPO_PUBLIC_API_BASE_URL=http://localhost:5001`; run `npx expo start --web --port 5173 --clear`; backend on 5001 with MongoDB replica set.
2. Sign in as an approved patient. Open Rekha: confirm the service cards show backend prices; with no bookings confirm "no bookings" states.
3. Book hourly: pick patient, hospital, date, time; confirm the price matches `/pricing/estimate`; double-tap Confirm and check only one `pending_payment` booking exists; wait past the hold and confirm it shows expired.
4. With Razorpay test keys configured, pay on web with a Razorpay test card; confirm the screen waits for backend `confirmed`. Close the checkout window mid-payment and re-open: no second order.
5. With a development Helper account accept the booking; check the meeting code appears only after assignment, then use the helper app to verify and watch the timeline advance.
6. Chat both ways; trigger a QR request from the helper and test Approve / Reject / Flag.
7. Cancel an unassigned booking; an instant confirmed one must show the lock message.
8. Family: grant `canBook` to a second account, book for the first patient; revoke and confirm access disappears.
9. Failure modes: stop the backend (error states + retry), expire the session (refresh/sign-out), open a booking id that belongs to another user (404 handled).
10. Android: needs the SDK decision in section 8 before payment can be tested; everything pre-payment can be tried in Expo Go with an emulator URL (`http://10.0.2.2:5001`).
