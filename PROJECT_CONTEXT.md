# Oeja SwasthSetu: Project Context and Change Log

This document records the Expo app and web backend integration work through 2026-12-06. It covers authentication, registration, the Admin and Doctor dashboards, partner profile management, volunteer dispatch, volunteer phone alerts, pharmacy operations, and lab bookings and reports.

- App: `OejaSwasthSetu-App` (Expo SDK 54, React Native 0.81, React 19, TypeScript strict). Path alias `@/*` → `src/*`.
- Web backend (Node/Express): `Oeja Web Application/Oeja-Web-Application/backend`. Web frontend: `.../frontend`.
- Navigation is React Navigation (not Expo Router). Colours come from `src/theme/colors.ts`, never hard-coded hex values. Signed-out screens live in `AuthNavigator`, signed-in screens in `AppNavigator`. (See `AGENTS.md`.)
- The volunteer, push, pharmacy, and lab changes are local to the mobile and web repository working trees. The registration date changes are in the app working tree. Backend integration was verified against disposable databases. Android, iOS, and web JavaScript bundles passed. Device testing and deployment remain pending. See §12 for current results.

---

## 1. Where the project started (baseline analysis, 2026-12-04)

The app was a demo. Findings at that point, most of which are now fixed:

| Baseline finding | Status now |
|---|---|
| No network layer (no axios/fetch, no auth header). | **Fixed**: `apiClient.ts` / `apiError.ts` (§3). |
| `env.apiBaseUrl` defined but unused. | **Fixed**: used by the client. |
| Every feature on demo data. | Auth, registration submissions, Admin, Doctor, partner profiles, volunteer dispatch, pharmacy orders and stock, and lab bookings and reports use backend data. Most patient-facing features and the hospital, clinic, and ambulance operations queues still use demo or local data. |
| `secureStorage` unused, no session restore. | **Fixed**: tokens in SecureStore, restore on launch (§4). |
| Backend not verified. | **Fixed**: every endpoint used was read in the backend source. |
| Registration uploads kept only file names. | **Fixed** for doctor and partner (real multipart files). |
| Doctor and partner landed on patient tabs. | **Fixed**: per-role navigators (§5). |

Facts from the baseline that still matter:
- `secureStorage` rejects values over 2048 characters (a very large JWT would fail to save). Key regex `^[A-Za-z0-9._-]{1,64}$`. On web it is memory-only.
- `preferencesStorage` (AsyncStorage) refuses keys that look sensitive (`token`, `secret`, `password`, `otp`, `session`, `auth`, `phone`, …).
- `PrivacyCover` signs the user out after 5 minutes in the background. This is local only, held in memory. If the OS kills the app first, the next launch restores the session regardless of time away.
- `EXPO_PUBLIC_API_BASE_URL` accepts `https://`, or `http://localhost|127.0.0.1|10.0.2.2` only in `__DEV__`. Physical devices on a LAN IP are rejected (use HTTPS or a tunnel). Android emulator uses `http://10.0.2.2:<port>`. An unset/invalid URL becomes `""` and the app shows a friendly error.
- Other env flags: `EXPO_PUBLIC_SKIP_LOGIN` (dev only, seeds a demo user), `EXPO_PUBLIC_ENABLE_ROUTE_EXPLORER`. The old `EXPO_PUBLIC_ENABLE_DEMO_AUTH` demo sign-in no longer exists in code paths for real accounts.
- Merge history: this app is a merge of a registration project (SDK 57, Expo Router) and the main app (SDK 54, React Navigation). `regRouter.ts` shims `router.push/replace/back`. See `docs/MERGE_NOTES.md`.
- Still demo or local on mobile: Patient Home and Profile, family and permissions, general notifications, Rekha hospital search, booking, payment and tracking, Scan, Vault and ABHA, Care, reminders, plans and privacy, and the patient-side Rekha Helper prototype. SOS can open the device dialer. Mobile SOS dispatch is pending.

---

## 2. Chronology of work

1. Repo analysis (above) and the API client (`apiClient.ts`, `apiError.ts`).
2. Email/password patient login against `POST /auth/login`, secure sign-out, stale-result protection.
3. Session restoration (persistent login) for legacy sessions.
4. Patient phone-OTP sign-in with modern cookie sessions.
5. Staff two-factor sign-in (Doctor, Partner, Volunteer; Admin added later).
6. Auth simplification: email/password is the only entry; the mobile OTP screen was removed.
7. Real registration for Patient, Doctor, Partner and Volunteer; web file-upload bug fixed.
8. Admin sign-in and the Admin Command Center (partner and doctor approve/reject).
9. Forgot password for all roles (additive backend endpoints, tested).
10. Doctor dashboard replica (Home, Schedule, Patients, Profile).
11. Partner registration: backend fix plus frontend validation for all four partner types.
12. Patient email sign-in gained a password-bound SMS challenge alongside existing staff 2FA. The legacy patient login remains available on the backend.
13. Volunteer operations replaced the sample dashboard with saved settings, foreground GPS, dispatch offers, and real assignment actions.
14. Volunteer dispatch gained phone push alerts, a durable retry queue, and device registration tied to the signed-in session.
15. Pharmacy and Chemist dashboards gained persisted orders and inventory, stock deductions on acceptance, and live updates over the shared account socket.
16. The Lab dashboard gained persisted home-collection and walk-in bookings, live sample status, and private report attachments.
17. Patient registration added keyboard entry for date of birth alongside the calendar picker.
18. Volunteer registration adopted the same date-of-birth field. Full dates in the registration forms use `DD-MM-YYYY`.
19. Sign-in rate limits (2026-12-07): the server's "too many attempts" block now locks the button for 60 minutes; 10 consecutive failures in the app lock it for 5 minutes (see §14).
20. Book Appointment rebuilt: doctors grouped by category with a filter, qualifications / experience / rating before booking, Online or clinic visit, per-doctor live dates and slots for the next 7 days, booked slots shown as booked, AM/PM times, success popup, clinic address box (§14).
21. Appointment reminders: a phone notification 10 minutes before each upcoming appointment, plus a backend in-app reminder (§14).
22. Rekha: Hospitals screen with full addresses, search and city filter; booking gained home pick-up and drop; hospitals now exist for every partner type on the backend (§14).

---

## 3. HTTP client and errors

`src/services/api/apiClient.ts`
- Exports: `tokenStore` (`getAccess`, `getRefresh`, `getKind`, `hasPendingLogout`, `save`, `saveAccess`, `markModern`, `clear`), `http`, `api` (`get`, `post`, `put`, `patch`, `delete`, `upload`), `invalidateAuthSession`, `getSessionKind`, `activateLegacySession`, `activateModernSession`, `refreshModernSession`, `endStoredSession`, `awaitSessionCleanup`, `flushPendingLogout`, `revokeModernSession`, `setSessionExpiredHandler`, type `RefreshOutcome`.
- **`api.get/put/post` return the response body directly** (not `{data}`).
- The request interceptor sends no token for URLs starting `/auth/login`, `/auth/register` or `/auth/phone/`. A 401 triggers a refresh for the active session kind only.
- **Single-flight refresh**: one shared promise. This is important: the backend has no replay grace window, so two concurrent refreshes look like token theft and revoke all of the user's sessions.
- `authGeneration` counter: a refresh started under an older generation cannot store a token, retry, clear tokens or sign out.
- All token writes/deletes go through one serialized queue (fixes a logout-vs-relogin race that wiped fresh tokens).
- Refresh result is classified `ok | invalid | unavailable`. Only a confirmed invalid refresh logs the user out. Offline, timeout, 429, 5xx, 503 ("not configured"), malformed 200 and storage errors keep the credentials.
- `getModernAccessToken()` provides the in-memory token to the authenticated Socket.IO client. `src/services/api/useAccountChanges.ts` joins the signed-in user's private room and reconnects after a token refresh. The volunteer, pharmacy, and lab dashboards use React Query to fetch records on socket events and poll every 15 seconds while focused and in the foreground. Events carry no assignment, order, booking, or report details. Sign-out clears the query cache.

`src/services/api/apiError.ts`: `ApiError(kind, message, status?, fieldErrors?, code?, retryAfterMs?)`, `toApiError`, `getErrorMessage`. `retryAfterMs` comes from body `retryAfter` (ms) or the `Retry-After` header (seconds). 5xx messages are generic. 429 bodies carry only a code, so messages are chosen in the app.

Rules applied everywhere: never log passwords, OTPs, challenge tokens or tokens (logs carry `{kind, status, code}` only); never read, copy or log the refresh cookie; no demo fallback after an API failure; no invented endpoints.

---

## 4. Authentication (current behaviour)

### Flow
```
Welcome (language) -> EmailSignIn
  First   : POST /auth/phone/patient/login
  Patient : SMS challenge -> StaffOtp screen
              -> POST /auth/phone/patient/otp -> cookie session -> patient app
  Fallback: when the patient challenge returns 401 or 404, POST /auth/login
              -> legacy tokens -> patient app, or 403 STAFF_2FA_REQUIRED -> staff challenge
  Staff   : after 403 STAFF_2FA_REQUIRED
              -> POST /auth/phone/staff/login -> StaffOtp screen
              -> POST /auth/phone/staff/otp  -> cookie session
              -> role navigator (Volunteer / Doctor / Partner / Admin)
Restore at start : legacy -> GET /patients/profile ; modern -> POST /auth/phone/refresh
Sign-out         : legacy tokens cleared ; modern session revoked via POST /auth/phone/logout
```
- Back from EmailSignIn → Welcome. Back from StaffOtp → EmailSignIn and the in-memory challenge is dropped. After sign-out the app returns to Welcome.
- Deep links `/signin` and the old `/login` open EmailSignIn (`linking.ts` alias). Unknown paths open NotFound. Both work only while signed out.
- The verification code is delivered by the backend SMS adapter. For now it is printed in the backend console (`SMS_DRIVER=console`). The app ignores any `devOtp` field.

### Email/password (patient legacy fallback)
- `loginWithEmail` → `POST /auth/login {email,password}`. Response must contain non-empty `_id, email, role, status, token, refreshToken` and string names, else an "unexpected response" `ApiError`. 401 always reads "Invalid email or password." (no enumeration).
- `signInWithEmail` (never throws): epoch check → refuse 2FA/non-patient/non-active (no tokens saved for refused accounts) → `invalidateAuthSession()` → `tokenStore.save` → re-check epoch → set user. Status `Approved` only (Pending/Rejected have their own messages).
- `sessionEpoch` discards late results after a sign-out or newer sign-in. `signOut()` stays synchronous for callers (`useOpenRoute`, `PrivacyCover`, Volunteer dashboard).
- Legacy JWTs are stateless: they cannot be revoked and have no server logout.

### Session restoration (`runRestore`, `SessionStatusView`)
- `authStatus`: `initializing | ready | restore_failed`. The loading view prevents a login-screen flash. "Try again" re-runs restore, "Sign out" runs normal sign-out.
- Legacy: tokens read from SecureStore → `GET /patients/profile` through the normal client (an expired access token triggers the single-flight refresh). 401/403 → tokens cleared; offline/5xx/404 → `restore_failed` with credentials kept.
- Modern: `POST /auth/phone/refresh`; valid → role/status checked; 401 → marker cleared, login screen; anything else → Retry.
- No API URL → signed out, credentials kept. `restoreSession()` is called once at startup in `App.tsx` (module-level promise guards double effects).
- Only tokens persist, never a password or profile. The profile response is reduced to id and name.

### Modern (cookie) sessions
| | legacy (patient email/password) | modern (patient and staff SMS challenge, including older patient phone-OTP sessions) |
|---|---|---|
| Access token | SecureStore | memory only |
| Refresh | stored token, `/auth/refresh` | HTTP-only cookie, `/auth/phone/refresh` |
| Marker | `oeja.sessionKind=legacy` | `oeja.sessionKind=modern` |
| Invalid when | 400/401/403 | 401 only (403 = missing CSRF header, a bug, not a dead session) |

- `/auth/phone/refresh` and `/auth/phone/logout` need the header `X-Requested-With: XMLHttpRequest`. Refresh rotates the cookie. Access tokens last 15 minutes.
- Sign-out writes a pending-logout marker (`oeja.pendingLogout`), clears local state at once, then calls logout. Failure (offline) is retried at next start, and the next sign-in waits for it.
- Sign-out waits for an in-flight refresh first, so a rotated cookie cannot outlive it.
- Cookie handling relies on React Native's Android networking forwarding cookies to `CookieManager` (XHR `withCredentials`, no `Origin` header on mobile, so CORS does not apply). **Verified by reading source, not on a device.** If a device test fails, the options (need approval) are a cookie-managing native module such as `@react-native-cookies/cookies` (dev build) or a backend option returning the refresh token in the body for native clients.

### Patient SMS sign-in
The phone-number-only UI was removed. Patient email/password sign-in now tries `POST /auth/phone/patient/login` first and verifies the SMS code with `POST /auth/phone/patient/otp`. Both patient and staff challenges use the `StaffOtp` screen. The backend keeps patient and staff challenges separate. The app falls back to the existing login on `AUTH_INVALID`, HTTP 401, or HTTP 404 from the patient challenge request. The standalone backend phone OTP endpoints remain available, and older modern sessions can still restore.

### Staff 2FA (Doctor, Partner, Volunteer, Admin)
| Step | Endpoint | Request | Response / errors |
|---|---|---|---|
| 1 | `POST /api/auth/login` | `{email,password}` | After the password is accepted, staff get 403 `{code:"STAFF_2FA_REQUIRED"}`. Status/active checks run after this, so a Pending staff account also reaches 2FA first. |
| 2 | `POST /api/auth/phone/staff/login` | `{email,password}` (email ≤254, password ≤72 bytes) | 200 `{challengeToken (64 hex), expiresIn:300}` and an SMS code. 401 `AUTH_INVALID`; 429 `STAFF_RATE_LIMITED` (10/email, 30/IP per hour), `OTP_COOLDOWN` (30 s), `OTP_RATE_LIMITED`, `OTP_LOCKED` (`retryAfter` ms); 400 `VALIDATION_ERROR`; 503 if Redis is down. |
| 3 | `POST /api/auth/phone/staff/otp` | `{challengeToken,otp}` | 200 `{user, accessToken}` plus the refresh cookie (access token claim `mfa:true`). 400 `OTP_INVALID` (wrong, expired and unknown are indistinguishable); 429 `OTP_LOCKED` (5 wrong codes lock 15 minutes). |

- The password exists only during the two sign-in calls. The challenge token lives in a module variable (`staffChallenge.ts`: expiry timer, `clear`), never in Zustand state, route params, storage or logs. It is cleared on success, refusal, cancel, sign-out, leaving the screen and expiry.
- The code screen shows a 5-minute timer (local timing decides "expired"). Wrong code stays on the screen. `OTP_LOCKED`, `AUTH_INVALID`, `STAFF_RATE_LIMITED` end the challenge and return to sign-in. Resend means going back and signing in again (the password is not kept).
- `runModernSignIn` handles patient and staff OTP results. It waits for any earlier logout, validates the response shape, checks role/status, writes only the `modern` marker, and keeps the access token in memory. A refused account's server session is revoked at once. A code check still running when the user leaves or signs out is dropped and its session revoked.
- A Pending staff member sees "account may not be approved yet" rather than a password error (backend behaviour).
- Restore for staff uses `/auth/phone/refresh` (server-verified `user`). Role profile endpoints are deliberately not called on restore (Doctor/Partner would show a false error on a 404; Volunteer's profile has no name).

### Forgot password (all roles)
Additive backend endpoints, tested (2 tests added):
- `POST /auth/phone/password/forgot {email}` → code sent to the account's registered phone (needs a usable phone; `AUTH_LEGACY_PHONE_COUNTRY_CODE=91` for 10-digit numbers).
- `POST /auth/phone/password/reset {email, otp, newPassword}` → also revokes the user's refresh-token families.
- OTP store scope prefix `reset:otp`. The challenge is only set after `otpStore.send` succeeds so a still-valid code is never overwritten during cooldown.
- App: `ForgotPasswordScreen.tsx` (two steps), link on EmailSignIn, route `/forgot-password`, `requestPasswordReset`, `resetPassword`, `resetError`.

---

## 5. Role navigation (`src/app/navigation/AppNavigator.tsx`)

`SignedInNavigator` picks by role. Each role has its own stack, so a staff account can never reach patient tabs or screens.

| Role | Navigator | Screens |
|---|---|---|
| patient | `PatientNavigator` | `MainTabs` plus all patient routes |
| volunteer | `VolunteerNavigator` | `VolunteerDashboard` at `/volunteer-dashboard` with native screen-capture protection. The patient stack does not register it. |
| admin | `AdminNavigator` | `AdminHome` (tabbed portal), `AdminDoctorDetail`, `AdminPartnerDetail` |
| doctor | `DoctorNavigator` | `DoctorDashboard` |
| partner | `PartnerNavigator` | `PartnerDashboard` (§8a and §8d) |

All include `NotFound`. `AccountRole = "patient" | "doctor" | "partner" | "volunteer" | "admin"`. The unhandled-action safety net opens NotFound.

Note: "Partner" in registration means an organisation (hospital/pharmacy/lab/ambulance). The patient-side `Partner` dashboard screen is a different concept (Rekha helper) and is unreachable from normal UI.

---

## 6. Registration (all real, no demo fallback)

`src/features/registration/services/registrationService.ts` (`send()` per kind; `registrationMessage` maps errors).

| Role | Endpoint | Notes |
|---|---|---|
| Patient | `POST /auth/register` | `patientBody` converts `DD-MM-YYYY` to ISO `YYYY-MM-DD` for `dateOfBirth` and adds the role. The selected gender is sent but does not persist in the current registration handler. Earlier bugs included the wrong endpoint `/auth/register/patient` and incorrect `role` and `dob` fields. |
| Doctor | `POST /auth/register-doctor` (multipart) | `doctorFormData`: three real files (`medicalLicense`, `degreeCertificate`, `governmentIdProof`). Created Pending. |
| Partner | `POST /auth/register-partner` (multipart) | `partnerFormData`: contact + org text fields and two files, `governmentIdProof` (owner/driver ID) and `medicalRegistrationCert` (licence/registration). Login is created from `contactEmail` (the organisation email). Created Pending. |
| Volunteer | `POST /auth/register` with `role:"Volunteer"` | Stores the account and `skillTags` only. Date of birth is kept in the registration draft for editing. |

- **File handling** uses `src/services/api/appendDocument.ts` for registration documents and lab reports. Native uses `{uri,name,type}` parts and web uses a Blob. Registration contexts hold `PickedDocument {uri,name,mimeType?}` values.
- Backend year rule for qualifications is 1980–current year; the app's `isValidYear` was aligned.
- `PartnerAccountScreen` collects contact name, role (Owner/Manager) and password; no second email.
- Post-registration the stack resets to `Welcome > EmailSignIn` (`regRouter.ts`). Review screens render `value.name` for documents.
- Backend partner type enum: Hospital, Clinic, Pharmacy, Lab, Ambulance, Chemist (`backendPartnerType`: "Multi-specialty" maps to Hospital).
- Registration payloads omit partner facilities, bed capacity, vehicles, operating hours, GST, and driver phone, plus volunteer availability preferences, location, ID documents, and selfie. The signed-in dashboards save supported facility settings and save a volunteer's current dispatch availability and GPS location separately.

### Registration date format

- Patient and volunteer registration share the date-of-birth field in `CreateAccountScreen.tsx`. Typing or pasting `22051990` displays `22-05-1990`. Selecting a date from the calendar fills the same field on Android, iOS, and web.
- `isValidDob` in `registrationValidation.ts` checks the format, calendar validity, future dates, and the existing 120-year limit. The placeholder and invalid-date message use `DD-MM-YYYY`. The error message and calendar button label have Hindi translations.
- Doctor qualifications collect a four-digit completion year. The partner registration screens collect operating times where applicable.

### Partner registration: backend fix (`validations/partner.validation.js`, `registerPartner`)
The first version was lost from the web repo; it was redone on 2026-12-05 (uncommitted) with `tests/partner.registration.test.js` (8 tests). Duplicates now return 409. Optional fields the web form sends (city, state, pincode, landmark, description, drug licence, establishment year) are validated too; `officialPhone` may be a landline (8-15 digits), `contactPhone` must be an Indian mobile because it is used for SMS sign-in.

Problems found: no input validation (a missing/oversized password crashed with 500); email not lowercased; phone like `+91 98110-00047` crashed the account model's canonical-phone step (500); if the partner profile failed to save, the login stayed behind ("Email is already registered" on retry); duplicate phone gave a 500.
Fixes: Joi validation first (contact name, role, email, 10-digit mobile 6–9 normalised from `+91`/`0`/spaces, password 8–72, org name, partner type, registration number, address, optional fields); upfront duplicate email/phone checks; rollback of the created user on any later failure; duplicate-key (11000) and Mongoose `ValidationError` turned into clear 400s. Backend tests: 126 of 128 pass; the 2 failures (`helper.model.test.js`) fail identically without these changes.

### Partner registration: frontend validation (all four types)
Shared rules in `utils/registrationValidation.ts` (kept in step with the backend): `normalizeIndianMobile`, `isValidOrgMobile`, `isValidOrgName` (2–150), `isValidLicenseNumber` (3–60: letters, digits, space, `- / . #`), `isValidAddress` (3–300), `isValidPersonName` (letters only, 2–100), `PASSWORD_MAX_LENGTH` (72), `parseClockTime` (`08:00 AM`), `isValidVehicleNumber`, `isValidDrivingLicense`.

| Screen | Checks |
|---|---|
| Partner type | A type must be chosen (message shown). |
| Organization (Hospital/Pharmacy/Lab/Ambulance) | Name, licence, address, 10-digit Indian mobile (6–9), email; validated on blur; typing clears the error; length limits (name 150, licence 60, address 300, phone 18, email 254); phone field filters characters; Indian placeholder; values trimmed on save. |
| Hospital facilities | Total rooms 1–10,000; ICU/general ≤10,000; at least one bed; at least one service; 5-digit limit. |
| Pharmacy services | At least one category; unless 24-hour: one open day, valid `08:00 AM` times, close after open. |
| Lab services | At least one test type; stations 1–50; turnaround time required. |
| Ambulance fleet | Base location 3–300; at least one vehicle; unique valid vehicle numbers; type; driver name (letters); **driver phone (new field, validated, shown on review, not sent)**; driving licence 6–20; radius 1–100. |
| Partner account | Contact name, password rules (≤72), blur validation. |
| Document upload (all types) | All required documents; file must be PDF/JPG/PNG (checked by MIME and extension); empty files rejected; 5 MB limit. |

Added 2026-12-05:
- Every error clears as soon as the field, chip, dropdown or counter is changed; hospital bed fields and invalid pharmacy hour rows are outlined red.
- Pharmacy hour inputs: max 8 characters, only digits, `:`, space and AM/PM.
- Lab turnaround and ambulance vehicle type must be one of the listed options; ambulance fleet capped at 20 vehicles (`MAX_VEHICLES`).
- Password: also checked against bcrypt's 72-byte limit (`fitsPasswordBytes`), so emoji or non-Latin letters can't exceed it.
- Changing the partner type clears uploaded documents (stale files from another type could otherwise be submitted).
- `utils/partnerSubmission.ts` (`partnerSubmissionProblem`, `REQUIRED_PARTNER_DOCUMENTS`): a whole-form check run by `registrationService.registerPartner` before sending, so a skipped step (web deep link to a review page) cannot submit.

---

## 7. Admin (Command Center)

`src/features/admin/`: `services/adminService.ts`, `store/adminStore.ts`, `components/AdminUi.tsx` (`AdminFrame`, `Section`, `Field`, `StateMessage`, `adminStyles`, also used by the doctor and partner dashboards), screens `AdminHomeScreen`, `AdminDoctorDetailScreen`, `AdminPartnerDetailScreen`.

Portal design (from the Stitch "Doctor Verifications List - SwasthSetu Admin" screen): `AdminHomeScreen` is a tabbed shell with a header (logo, ADMIN badge, initials avatar, "Back to Admin Command Center" on non-dashboard tabs) and a 5-tab bottom bar. It loads pending doctors and partners once into `adminStore`; the tabs live in `screens/panels/`:
- `AdminDashboardPanel`: pending counts (tap to open the tab) and the latest 3 doctors / partners.
- `AdminDoctorsPanel`: the Stitch screen. Gold pending stat card, "Oldest: Xh" (real wait since the oldest `createdAt`, replacing the design's fixed SLA), specialization filter pills built from the data, newest-first cards with "Review Details", and a Pending / Approved switch.
- `AdminPartnersPanel`: same layout for partner applications, filtered by partner type.
- `AdminReportsPanel`: `GET /analytics/admin-stats` (total users, appointments, appointments per month summed over all years) plus queue counts.
- `AdminProfilePanel`: name, role, sign out with confirmation.
Review screens (Stitch "Doctor Verification Details"): `AdminDoctorDetailScreen` and `AdminPartnerDetailScreen` use `components/AdminReviewUi.tsx` (`ReviewScreen`, `InfoCard`, `InfoGrid`/`InfoField`, `NumberedItem`, `NoteRow`, `DocumentItem`, `DecisionCard`). Layout: portal header, "Back to list", serif title with an italic accent, a `#XXXXXX` reference from the record id, a "Pending review" pill, info cards, then the decision card. The portal tab bar stays visible; tapping a tab opens `AdminHome` with `{ tab }`. Left out because the backend has no data for them: the NMC pre-screen banner, "OTP verified", the registration "Active" badge, document size/hash labels, and the audit-ledger wording (decisions are only logged on the server with the admin id).
Shared pieces are in `components/AdminPortalUi.tsx`; colours are the `admin*` tokens in `src/theme/colors.ts`. Headings use the system serif (Georgia / serif) because Cormorant and EB Garamond are not bundled. Left out on purpose because the backend has no data for them: the notification bell, "Node 01", and the fixed queue SLA.

Backend (`routes/admin.routes.js`, `protect` + `authorizeRoles('Admin')`):
- `GET /admin/pending-approvals` partner applications
- `PUT /admin/approve-partner/:id`, `PUT /admin/reject-partner/:id`
- `GET /admin/pending-doctors`, `GET /admin/pending-doctors/:doctorId`
- `PUT /admin/approve-doctor/:doctorId {verificationNotes?}`, `PUT /admin/reject-doctor/:doctorId {rejectionReason}` (required)
- `GET /admin/doctors/approved`, `GET /analytics/admin-stats` (Reports tab)
- `GET /admin/doctors/approved`

Responses are parsed at runtime and reduced to displayed fields; only `https://` document URLs are kept and opened externally. Admin signs in with the same email + staff-2FA flow. Not built: Rekha helper approvals, hospitals, bookings, refunds, ops desk, OejaScan.

---

## 8. Doctor dashboard (`src/features/doctor/`)

One screen (`DoctorDashboardScreen`) with a bottom tab bar; each panel reloads on tab change. `components/useLoad.ts` handles loading/error/refresh and ignores results after unmount.

| Tab | What it does | Backend |
|---|---|---|
| Home | Welcome, AskDoc Online/Offline toggle, stat cards: Appointments Today (not cancelled), Pending Requests (`Scheduled`), Total Patients; cards open the matching tab. | `GET /appointments/doctor-schedule`, `GET /doctors/my-patients`, `GET /doctors/profile`, `PUT /doctors/online-status {isOnline}` |
| Schedule | Appointment list and Accept / Reject / Complete controls. Availability: 15/30/45/60 min, per-day switch and HH:MM times (validated, end after start). | `GET /appointments/doctor-schedule`, `PUT /appointments/:id/status`, `GET`/`PUT /doctors/schedule`. See §13 for the appointment update issues. |
| Patients | Searchable list (name, patient ID, email, phone). | `GET /doctors/my-patients` |
| Profile | Edit designation, hospital, specialization, fee, bio. | `GET`/`PUT /doctors/profile`. The server ignores empty values. The Hospital / clinic field is sent as `hospital`, which is absent from the Doctor schema, so that edit does not persist. |

The Doctor dashboard still lacks screens for vault records and record-access requests, prescriptions, notifications, and the radiology worklist. The mobile service contains API methods for record-access requests, prescription creation, and notifications, but the screens do not call them.

---

## 8a. Partner dashboard (`src/features/partnerDashboard/`)

The partner dashboard started with the web profile and service settings. `PartnerDashboardScreen` now selects a portal and tabs by partner type. Profile and service settings use `GET`/`PUT /partner/profile` with `protect` and `authorizeRoles('Partner')`. Saving Facility or Services also updates the dashboard's copy of the profile. Pharmacy and Chemist use the separate live operations API in §8d.

| Tab | What it does |
|---|---|
| Home | Facility name, type, contact, verification pill; Hospital: ICU/general bed availability bars; Ambulance: dispatch toggle and vehicle; Chemist: home-delivery toggle; stats (services listed, operating hours, associated doctors for hospitals). |
| Services | Services/tests as chips (add, remove, type-specific suggestions, max 30 × 60 chars); Hospital: 4 bed counts (0–10,000, available ≤ total, at least one bed); Ambulance: vehicle number + availability; Chemist: home delivery. |
| Facility | Read-only account (type, contact, sign-in email, licence); editable name, 10-digit mobile, address (street, city, state, 6-digit PIN, landmark), hours (HH:MM or 24/7, optional). |

Backend facts:
- Type blocks are saved only for `Hospital` (beds), `Ambulance` (fleet) and `Chemist`/`Pharmacy` (home delivery, `Pharmacy` added in §9). Clinic and Lab have services only.
- The controller reads beds flat in `hospitalDetails`; the web sends `hospitalDetails.beds`, so web bed edits are silently ignored. The app sends the flat shape.
- Approve/reject now set `verificationStatus` (§9). Partners approved earlier only have `isVerified: true`, so the app also treats that as verified.
- `GET /partner/stats` returns a hard-coded 0 for service requests, so it is not used.
- The web `ManageServices` still shows the home-delivery section for `Chemist` only.
- `PUT /partner/profile` has no server-side validation; the app validates, but the server should too.

---

## 8b. Volunteer dashboard and dispatch

The signed-in volunteer dashboard reads saved availability, in-app/SMS/email preferences, the last shared position, pending dispatch offers, and the active assignment. The fictional emergency and GPS location were removed. The dashboard shows an empty state when there are no offers.

| Mobile action | API under `/api` |
|---|---|
| Load settings | `GET /volunteers/profile` |
| Go online or offline | `PUT /volunteers/availability` with `{ isAvailable }` |
| Save alert preferences | `PUT /volunteers/preferences` with `inAppEnabled`, `smsEnabled`, and `emailEnabled` |
| Share device location | `PUT /volunteers/location` with GeoJSON `{ type: "Point", coordinates: [longitude, latitude] }` |
| Load offers and active assignment | `GET /volunteers/active-assignment` returns `{ assignment, offers }` |
| Respond to an offer or close an accepted assignment | `POST /emergencies/:id/respond` with `action` set to `acknowledge`, `accept`, `decline`, or `close` |

- **Use My GPS Location** requests foreground permission through `expo-location` and saves the actual coordinates when the volunteer asks. The dashboard displays the last saved location and update time. Dispatch matching requires a recorded position, an available and approved volunteer, and no active assignment. Continuous location tracking is outside this flow.
- Pending offers show distance, notification time, and acknowledgement status. The accepted volunteer receives the address and medical summary. Acknowledged offers can still be accepted or declined. Declined, closed, and claimed offers leave other volunteers' lists.
- MongoDB transactions keep acceptance and the volunteer's assignment state consistent. One volunteer can claim an offer, and a volunteer cannot accept a second assignment while busy. Closing or cancelling the emergency clears the linked active assignment. Accepting sets availability to offline.
- The backend broadcasts `volunteer.assignment-changed` after saving the updated state. Foreground dashboards refetch over the HTTP API, with a 15-second polling fallback. The dispatch record is saved before alerts are sent so a volunteer can open the offer immediately.

## 8c. Volunteer phone alerts when the app is closed

- **Volunteer Dashboard → Phone Alerts → Enable phone alerts** prompts for system permission and registers the device with Expo. An eligible volunteer can receive new dispatch offers when the app is backgrounded or closed. Tapping the alert opens the app and refreshes the volunteer dashboard once the session is available.
- `PUT /api/auth/phone/volunteer/push-device` accepts an Expo token or `null` to remove the registration. It uses the HTTP-only refresh cookie and the CSRF header. `VolunteerPushDevice` ties the device to an approved volunteer's active MFA session family. A signed-out, expired, or revoked family is excluded from future sends.
- The backend stores pending delivery attempts on emergency dispatch records. The worker polls every three seconds, uses a 30-second claim lease, retries transient failures up to four attempts, and stops sending alerts for offers older than five minutes. Expo tickets and receipts are checked for invalid devices. The lock-screen payload contains a generic message and no patient details. SMS and email use the existing volunteer preferences.
- Native setup uses `expo-notifications` and `expo-constants`. `app.config.js` can read `EXPO_PUBLIC_EAS_PROJECT_ID` for Expo project linkage and `GOOGLE_SERVICES_JSON` for the Android Firebase config file path. Android needs FCM credentials and iOS needs APNs credentials. `EXPO_ACCESS_TOKEN` is a backend-only setting used when Expo push access-token security is enabled.
- A configured native build and a running updated backend are required for phone delivery. Live delivery on a handset remains unverified.

## 8d. Pharmacy and Chemist operations

Verified Pharmacy and Chemist partners now use MongoDB-backed Dashboard, Orders, and Stock screens. Profile and Services continue to use the partner profile API. The pharmacy order and stock seeds were removed. The other partner operations queues still use their existing sample data.

| Mobile flow | API under `/api/partner/pharmacy` |
|---|---|
| Load stock, open and recent closed orders, and the delivery setting | `GET /operations` |
| Add an inventory item | `POST /stock` with name, quantity, and reorder level |
| Adjust stock or update the reorder level | `PATCH /stock/:id` with `{ delta, expectedQuantity }` or `{ reorderLevel }` |
| Record an order received by the pharmacy | `POST /orders` with a request key, reference, prescription/OTC type, pickup/delivery choice, and stock line quantities |
| Accept, decline, mark ready, or complete an order | `PATCH /orders/:id/status` |

- Staff start with **Stock → Add stock item**, then use **Orders → Record an order** for orders received by the pharmacy. A delivery order requires the pharmacy's home-delivery setting and a delivery address. This workflow covers staff-entered orders. Patient checkout and external order imports remain outside it.
- Order states are `new → accepted → progress → done`, with `new → declined` for refusals. The UI labels `progress` as Ready and uses **Mark collected** or **Mark delivered** to complete fulfillment. The dashboard shows all open orders and up to 50 recent closed orders.
- Accepting updates the order and deducts every line from stock in one MongoDB transaction. A shortage rolls back the entire acceptance. Retrying the same accepted status does not deduct again. The order request key avoids duplicate submissions, and stock adjustments check the expected quantity to catch stale writes.
- `PharmacyStock` and `PharmacyOrder` are scoped to the authenticated pharmacy. The backend emits `pharmacy.operations-changed` to that partner's private socket room. The foreground dashboard refetches the API, with a 15-second polling fallback. Pharmacy operations screens use native screen-capture protection.

---

## 8e. Lab bookings and reports

Verified Lab partners use the live Dashboard and Bookings tabs. The Tests and Profile tabs continue to use saved partner settings. Lab staff list tests under **Tests**, then enter walk-in or home-collection details under **Bookings → Record a booking**. The scheduled time is entered and displayed in IST. Home collection requires an address. The server validates the selected test against the lab's current test list.

| Mobile flow | API under `/api/partner/lab` |
|---|---|
| Load test offerings and open or recent closed bookings | `GET /operations` |
| Record a booking | `POST /bookings` |
| Confirm, decline, or mark a sample collected | `PATCH /bookings/:id/status` |
| Attach a PDF, JPEG, or PNG report after sample collection | `POST /bookings/:id/report` as multipart field `file`, up to 5 MB |
| Open the attached report | `GET /bookings/:id/report` for a two-minute private download link |

- `LabBooking` records are scoped to the authenticated lab, and request keys prevent duplicate bookings on retry. A booking moves from New to Confirmed to Sample collected. Attaching the report moves it to Report attached. A new booking can also be declined.
- The server verifies file signatures and uses the existing private Vault storage adapter. The booking retains report metadata. The lab report remains attached to the booking, with access restricted to the owning lab. Patient self-service booking and patient Vault delivery are outside this flow.
- Lab changes emit `lab.operations-changed` to the signed-in account room. Open dashboards refetch on the event, with a 15-second refresh fallback. The dashboard and booking panels use native screen-capture protection.

---

## 9. Backend change log

### Earlier account and partner integration

| File | Change |
|---|---|
| `src/modules/auth/auth.routes.js` | `/password/forgot`, `/password/reset`, `RefreshToken` import |
| `src/modules/auth/otp.store.js` | `reset` scope prefix `reset:otp` |
| `src/modules/auth/tests/auth.test.js` | 2 tests (auth suite 23/23) |
| `validations/partner.validation.js` | **new**: partner registration schema and phone normalisation |
| `controllers/auth.controller.js` | `registerPartner` rewritten (validation, duplicate checks, rollback, error mapping) |
| `controllers/partner.controller.js` | Home delivery saved for `Pharmacy` as well as `Chemist`; only boolean values accepted |
| `controllers/admin.controller.js` | `approvePartner` sets `verificationStatus: 'Fully Operational'`; `rejectPartner` sets `isVerified: false`, `verificationStatus: 'Rejected'` |
| `tests/partner.controller.test.js` | **new**: 5 tests for the two changes above |
| `tests/partner.registration.test.js` | **new**: 8 tests for partner registration validation, duplicates, rollback (full suite 139/141, same 2 pre-existing `helper.model` failures) |

The web frontend file-upload fix switched the upload to a Blob in FormData. The test counts in the earlier entries record the original runs. See §12 for the latest results.

### Volunteer, push, pharmacy, and lab changes

| Backend files | Change |
|---|---|
| `routes/volunteer.routes.js`, `controllers/volunteer.controller.js` | Volunteer settings, per-account dashboard rate limiting, offer discovery and accepted assignment details |
| `controllers/emergency.controller.js`, `services/emergency.service.js`, `models/EmergencyRequest.js` | Transactional assignment responses and closure, matching from saved positions, account socket updates and persisted push delivery attempts |
| `src/modules/auth/auth.routes.js`, `src/modules/auth/index.js`, `models/VolunteerPushDevice.js`, `services/volunteerPushDevices.service.js` | Session-bound push registration, token ownership and indexes |
| `services/volunteerPush.service.js`, `server.js` | Expo delivery, retries, receipts, and worker startup/shutdown |
| `routes/partner.routes.js`, `routes/pharmacy.routes.js`, `controllers/pharmacy.controller.js`, `models/PharmacyOperations.js`, `validations/pharmacy.validation.js` | Verified pharmacy access, inventory and order storage, validation, transactional stock deductions, live change events |
| `routes/partner.routes.js`, `routes/labBooking.routes.js`, `controllers/labBooking.controller.js`, `models/LabBooking.js`, `validations/labBooking.validation.js` | Verified lab access, booking and sample transitions, private report attachments, and live change events |
| `tests/integration/volunteerDashboard.integration.test.js`, `volunteerPush.integration.test.js`, `pharmacyOperations.integration.test.js`, `labBookings.integration.test.js` | HTTP and MongoDB regression coverage for the four integrations |

### Appointments, sign-in limits, Rekha facilities (2026-12-07)

See §14 for the behaviour. Files changed in the backend (`Oeja-Web-Application/backend`; the web repo's `PROJECT_CONTEXT.md` has the same list):

| Backend files | Change |
|---|---|
| `src/modules/auth/auth.routes.js`, `otp.store.js`, `dev.redis.js` | Staff / patient two-factor login counts only failed password checks (10 per email, 30 per IP per hour) through `FAIL_LUA`; a correct password clears the email counter; a wrong role does not count |
| `utils/appointmentSlots.js` (new), `controllers/doctor.controller.js`, `routes/doctor.routes.js` | `GET /doctors/:id/availability`: today + 6 days from the doctor's own schedule, every slot listed with booked ones flagged; `GET /doctors` returns only public fields to patients |
| `controllers/appointment.controller.js`, `models/Appointment.js`, `models/Doctor.js`, `validations/appointment.validation.js` | Booking checks mode, 7-day window and that the slot is offered; online and clinic share one slot; partial unique index on doctor + day + slot for active appointments; `mode`, `reminderSentAt`, `consultationModes` |
| `services/appointmentReminder.service.js` (new), `server.js` | Worker: one in-app notification (patient and doctor) when an appointment is 10 minutes away |
| `services/partnerFacility.service.js` (new), `controllers/auth.controller.js`, `controllers/admin.controller.js`, `models/Hospital.js`, `controllers/hospital.controller.js` | Every partner type gets a `hospitals` record on registration; approval enables Rekha for Hospital / Clinic with a standard setup; rejection switches it off; `location` is optional, `partnerType` added |
| `scripts/backfill-partner-facilities.mjs`, `scripts/seed-rekha-sample-hospitals.mjs` (new) | Backfill for existing partners; placeholder sample hospitals. Both are dry runs unless `--confirm` is passed |

---

## 10. File map (app)

- `src/services/api/` `apiClient.ts`, `apiError.ts`, and `useAccountChanges.ts`
- `src/features/auth/` services (`authService`, `staffChallenge`), store (`authStore`), screens (`WelcomeScreen`, `StaffOtpScreen`), components (`SessionStatusView`), validation (`authValidation`, `validateOtp` kept)
- `src/features/registration/` screens (account: `CreateAccountScreen`, `EmailSignInScreen`, `ForgotPasswordScreen`; partner: `PartnerTypeScreen`, `PartnerAccountScreen`, four type folders; doctor; volunteer; patient), context (Doctor/Partner/Volunteer), navigation (`regRouter`, `registrationPaths`, `registrationRoutes`), `utils/registrationValidation.ts`, components (`UploadCard`, `PasswordRequirements`, …)
- `src/features/admin/`, `src/features/doctor/`, `src/features/partnerDashboard/`, `src/features/volunteer/`
- Volunteer wiring lives in `VolunteerDashboardScreen.tsx`, `volunteerService.ts`, `useVolunteerDashboard.ts`, and `useVolunteerPush.ts` under `src/features/volunteer/`.
- Pharmacy wiring lives in `PartnerDashboardScreen.tsx`, `PharmacyHomePanel.tsx`, `PharmacyOrdersPanel.tsx`, `PartnerStockPanel.tsx`, and `pharmacyService.ts` under `src/features/partnerDashboard/`.
- Lab wiring lives in `PartnerDashboardScreen.tsx`, `LabHomePanel.tsx`, `LabBookingsPanel.tsx`, and `labService.ts`. Both lab and pharmacy reuse `PartnerFormFields.tsx` and `usePartnerOperations.ts`. Lab reports and registration documents share `src/services/api/appendDocument.ts` for native and web uploads.
- `app.json`, `app.config.js`, and the package files hold native location and notification configuration and the dependencies `expo-location`, `expo-notifications`, `expo-constants`, and `socket.io-client`. New volunteer and pharmacy labels have entries in `src/i18n/hiRegistrationStrings.ts`.
- `src/app/navigation/` `AppNavigator`, `AuthNavigator`, `navigationTypes`, `linking`, routes
- `src/types/user.ts`, `src/store/sessionReset.ts` (`onSessionReset` clears stores on sign-out)

Routes added or changed include `EmailSignIn` (`signin`, alias `login`), `ForgotPassword`, `StaffOtp`, `PartnerAccount` (`/partner/account`), `AdminHome`, `AdminDoctorDetail:{id}`, `AdminPartnerDetail:{id}`, `DoctorDashboard`, `PartnerDashboard`, and the volunteer-only `VolunteerDashboard`. `Login`, `StaffHome`, and `AdminDoctors` were removed. The Doctors tab replaces `AdminDoctors`.

---

## 11. Security notes

- Passwords, OTPs, challenge tokens and tokens are never logged or stored beyond what is described; the app never extracts the refresh cookie.
- No OTP bypass: a staff session exists only after the server accepts a valid code. The app never signs in from the 403 alone.
- Client role/status checks are UX only; the backend enforces them.
- The first login step reveals that an email/password pair is a staff account (backend design).
- Volunteer offers and pharmacy order updates use authenticated account socket rooms. The app fetches the underlying records through role-scoped APIs, and volunteer push payloads contain generic text suitable for a lock screen.
- Volunteer assignment claims and pharmacy stock deductions require MongoDB transactions. Use a replica set or sharded cluster for deployments running these flows.
- Organisation policy for this repo: never put lists of customer PII in chats; use clearly fabricated test personas; do not upload customer data received through secure channels (SFTP, Box, secure email). Employee names are allowed.
- Never commit secrets or any `.env*` file (the repository security scan fails the PR).

---

## 12. Verification status and pending tests

Latest local verification:

| Check | Result |
|---|---|
| Backend unit and HTTP tests, including the auth route suite | 170 passed with the documented `AUTH_LEGACY_PHONE_COUNTRY_CODE=91` setting. The two Helper model tests that previously failed without that setting passed with it configured. |
| Targeted real MongoDB integration | Four checks passed for volunteer dispatch, volunteer push, pharmacy operations, and lab bookings. Verified pharmacy stock rollback, volunteer push retry and logout behavior, lab report persistence and private links, and account isolation. Push provider responses were mocked. Lab file storage was tested locally. |
| Live backend socket messages | Authenticated localhost Socket.IO checks confirmed private change events for volunteer dispatch, pharmacy operations, and lab bookings. |
| Auth storage and races | Nine checks passed in a separate run against disposable MongoDB and Redis instances. |
| Registration date checks | App handler checks with mocked platform and API calls passed for typed dates, pasted dates, validation errors, calendar selections, volunteer edit prefill, and the patient ISO API payload. |
| App export | Android, iOS, and web JavaScript exports passed with `npx expo export --platform all --no-bytecode`. The local Hermes compiler exited with `SIGKILL` on an earlier Android bytecode export. |
| TypeScript | The only reported error in the latest `tsc --noEmit` run was the existing Doctor appointment status mismatch in `DoctorSchedulePanel.tsx`. |

The integration test files run from `backend/` with `MONGO_REKHA_TEST_URI` set to a disposable MongoDB replica set. The tests require the database path `oeja_rekha_test` or `oeja_rekha_it` and create separate temporary databases. They are skipped when the variable is absent. The full mobile flows and the production deployment were outside these verification runs.

Device/runtime tests still to do:
- **Cookie persistence (the key one):** staff sign-in, kill and relaunch, session should restore via refresh with no login flash. Also the first refresh after 15 minutes.
- Email login for Patient; Pending/Rejected/inactive accounts refused with no tokens left; 429, offline, timeout, unset base URL.
- Staff: wrong code, five wrong codes (lockout alert), expired code, leaving the code screen mid-verify, double-tap Verify, quick sign-out/sign-in, Admin and Pending accounts.
- Sign-out online and offline (pending-logout retry), then relaunch.
- Registration: patient, doctor (3 documents accepted on native and web), partner (all four types, with duplicate email/phone and bad phone formats), volunteer; check no orphan login remains after a failed partner registration.
- Confirm keyboard entry and calendar selection show the same `DD-MM-YYYY` value in patient and volunteer registration on devices and in browsers.
- Admin approve/reject for a doctor and a partner; the approved account can then sign in.
- Forgot password end to end (code in the backend console), including cooldown.
- Doctor dashboard against real data: toggle online, accept/reject/complete, save availability and profile.
- Volunteer dashboard on a phone: grant GPS permission, share location, go online, receive an offer, and verify acknowledge, decline, accept, and close against the updated backend.
- Volunteer phone alerts on a configured native build: enable permission, receive an offer with SwasthSetu backgrounded or closed, tap it, and verify that signed-out sessions stop receiving new pushes. Test live SMS and email separately when their provider credentials are configured.
- Pharmacy on a phone: add stock, record pickup and delivery orders, accept and fulfill an order, and confirm another open dashboard updates. Verify the empty state before the pharmacy enters inventory.
- Lab on a phone: list tests, record a booking, confirm and collect a sample, then attach and retrieve a report using the configured private storage. Confirm that another open lab dashboard updates and a different lab cannot open the report.
- Deep links `/signin`, `/login`, a bad path on web.

---

## 13. Known limitations and risks

1. Cookie persistence on device is unverified (§4).
2. Lost refresh response: if the server rotates the cookie but the reply never arrives, the next refresh counts as replay and revokes all of that user's sessions. A short backend replay-grace window would fix it (proposal only).
3. A failed offline logout leaves the server session alive until retried; signing in again first replaces the cookie so the old session can no longer be revoked (expires within 30 days).
4. Patient email sign-in attempts the SMS challenge, but the backend still issues legacy patient tokens from `POST /auth/login`. Patient 2FA is therefore optional at the backend. Legacy email-login JWTs cannot be revoked.
5. Forgot password needs a usable registered phone number.
6. Some volunteer and partner onboarding fields remain outside their registration payloads (§6). Volunteer dispatch, Pharmacy/Chemist operations, and lab bookings and reports now use backend data. The mobile hospital, clinic, and ambulance operations queues still use samples.
7. The Doctor **Reject** action sends `Cancelled`, while the mobile service signature expects `Rejected`. Both are distinct statuses at the backend. The appointment mutation route checks the Doctor role, but its handler still lacks an appointment ownership check. The Doctor profile cannot clear empty fields or persist Hospital / clinic edits. Vault, prescriptions, notification handling, and the radiology worklist are absent from the Doctor screens.
8. Admin features beyond partner/doctor verification are not built.
9. Volunteer push delivery requires a configured native build and live provider testing (§8c). Mobile SOS dispatch, local medication notifications, and native Razorpay/UPI payments remain pending. Volunteer GPS is available as a foreground action.
10. Compliance: health data, ABHA and identity documents are involved. Define consent, retention and encryption with the backend (DPDP Act / ABDM) before real data. The README marks this as a prototype.
11. The mobile CI workflow does not run TypeScript or exercise an on-device build. See §12 for local verification and the known build issues.
12. Remaining mobile integration areas include patient profile and family data, general notifications, hospital discovery, Vault and ABHA, Rekha booking and payment, Scan upload and payment, the other partner operations queues, and SOS dispatch and reminders.

---

## 14. Patient app changes, 2026-12-07

### Sign-in (`EmailSignInScreen.tsx`, `authStore.ts`, `authService.ts`)
- Server 429 `STAFF_RATE_LIMITED`: message "try again in about an hour"; the button locks for 60 minutes (no requests while locked, so the server window can expire).
- 10 consecutive failed attempts in the app: "try again in 5 minutes", 5-minute lock. Success resets the count.
- "Sign-in is temporarily unavailable" is the app's text for any server 5xx. It appeared once because of a backend error (`redis.incr`), now fixed.

### Book Appointment (`features/care/screens/PatientAppointmentsScreen.tsx`)
- Category filter chips; doctors grouped by category with name, summary (qualifications, years, rating) and fee.
- Selecting a doctor opens, directly below that doctor: details, appointment type (Online / Visit clinic, from the doctor's modes), clinic box (name and address) for clinic visits, available dates, slots.
- Dates and slots come from `GET /doctors/:id/availability` for the chosen doctor only; today + next 6 days; refreshed every 30 s and after booking. Online and clinic share the same slots; booked slots are greyed and labelled "Booked".
- Times shown as AM/PM (`formatTime`); stored and sent as `HH:MM`.
- Success popup with doctor, date, time and type; OK closes it, then opens My Appointments. My Appointments shows type and clinic address.
- Types and service: `BookingDoctor` (qualifications, experienceYears, rating, reviews, designation, bio, clinicAddress, modes), `AvailabilityDay` (slots, bookedSlots), `doctorAvailability()`; hooks `useDoctorAvailability`.

### Appointment reminders (`features/home/services/appointmentReminders.ts`, `useDashAppointments`)
- Schedules a local notification 10 minutes before each Scheduled / Accepted appointment and removes it when the appointment is cancelled or past. Skipped on web. Asks for notification permission the first time. Needs a native build (Expo Go is limited).
- The backend also sends an in-app notification at the same time.

### Rekha (`features/rekha/`)
- `HospitalsScreen`: search, city chips, live count and refresh, full address (street, area, city, state, PIN), departments, visit lengths, meeting gates, "Home pick-up & drop" tag, "Book Rekha here".
- `BookRekhaScreen`: spacing under the hourly-visit button; "What Rekha does" lists home pick-up and drop; new Home pick-up & drop section (required pick-up address, optional separate drop address, optional travel mode) sent as `pickupAddress`, `dropAddress`, `preferredTravelMode`; selected hospital shows its full address.
- `RekhaHospital` gained `pinCode` and `fullAddress`; `bookingStore` gained pickup / drop / travel fields.
- The list only shows hospitals with `rekhaEnabled: true`. Partners now create these records on the backend (see §9); existing partners need `scripts/backfill-partner-facilities.mjs --confirm` once.

### Known gaps
- No doctor screen yet for choosing Online / Clinic; every doctor offers both by default.
- Pick-up address is free text, not a map pin. Rekha tracking and payment screens are unchanged.
