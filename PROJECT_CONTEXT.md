# Oeja SwasthSetu: Project Context and Change Log

The single reference for everything changed in the Android app (and the web backend) while connecting the app to the real backend. It replaces and includes the earlier reports: Android integration analysis, email auth, session restoration, phone OTP, staff 2FA, and auth simplification. It also covers the later work that had no report: registration, admin, forgot password, the Doctor dashboard and partner validation.

- App: `OejaSwasthSetu-App` (Expo SDK 54, React Native 0.81, React 19, TypeScript strict, branch `dev`). Path alias `@/*` → `src/*`.
- Web backend (Node/Express): `Oeja Web Application/Oeja-Web-Application/backend`. Web frontend: `.../frontend`.
- Navigation is React Navigation (not Expo Router). Colours come from `src/theme/colors.ts`, never hard-coded hex values. Signed-out screens live in `AuthNavigator`, signed-in screens in `AppNavigator`. (See `AGENTS.md`.)
- Nothing here has been run against a live backend or on a device. Every phase was checked with `npx tsc --noEmit` and `npx expo export --platform android` (both pass) and code review only. See §12.

---

## 1. Where the project started (baseline analysis, 2026-12-04)

The app was a demo. Findings at that point, most of which are now fixed:

| Baseline finding | Status now |
|---|---|
| No network layer (no axios/fetch, no auth header). | **Fixed**: `apiClient.ts` / `apiError.ts` (§3). |
| `env.apiBaseUrl` defined but unused. | **Fixed**: used by the client. |
| Every feature on demo data. | **Partly fixed**: auth, registration, admin and doctor are real. Patient features (Rekha, scan, vault, family, care, partner/volunteer dashboards, notifications) are still demo. |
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
- Still demo / unconnected (not in scope so far): Home offers, Rekha booking/payment/tracking, Scan, Vault/ABHA, Family, Care (doctor call, symptoms, reminders, SOS), Plans/Privacy, the patient-side Partner and Volunteer dashboards, notifications. Hard-coded prices and members ("Ramesh", "Sunita") are still there.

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

`src/services/api/apiError.ts`: `ApiError(kind, message, status?, fieldErrors?, code?, retryAfterMs?)`, `toApiError`, `getErrorMessage`. `retryAfterMs` comes from body `retryAfter` (ms) or the `Retry-After` header (seconds). 5xx messages are generic. 429 bodies carry only a code, so messages are chosen in the app.

Rules applied everywhere: never log passwords, OTPs, challenge tokens or tokens (logs carry `{kind, status, code}` only); never read, copy or log the refresh cookie; no demo fallback after an API failure; no invented endpoints.

---

## 4. Authentication (current behaviour)

### Flow
```
Welcome (language) -> EmailSignIn
  Patient : POST /auth/login -> legacy tokens (SecureStore) -> patient app
  Staff   : POST /auth/login -> 403 STAFF_2FA_REQUIRED
              -> POST /auth/phone/staff/login -> StaffOtp screen
              -> POST /auth/phone/staff/otp  -> cookie session
              -> role navigator (Volunteer / Doctor / Partner / Admin)
Restore at start : legacy -> GET /patients/profile ; modern -> POST /auth/phone/refresh
Sign-out         : legacy tokens cleared ; modern session revoked via POST /auth/phone/logout
```
- Back from EmailSignIn → Welcome. Back from StaffOtp → EmailSignIn and the in-memory challenge is dropped. After sign-out the app returns to Welcome.
- Deep links `/signin` and the old `/login` open EmailSignIn (`linking.ts` alias). Unknown paths open NotFound. Both work only while signed out.
- The verification code is delivered by the backend SMS adapter. For now it is printed in the backend console (`SMS_DRIVER=console`). The app ignores any `devOtp` field.

### Email/password (patient, legacy session)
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
| | legacy (email) | modern (staff, older phone-OTP patients) |
|---|---|---|
| Access token | SecureStore | memory only |
| Refresh | stored token, `/auth/refresh` | HTTP-only cookie, `/auth/phone/refresh` |
| Marker | `oeja.sessionKind=legacy` | `oeja.sessionKind=modern` |
| Invalid when | 400/401/403 | 401 only (403 = missing CSRF header, a bug, not a dead session) |

- `/auth/phone/refresh` and `/auth/phone/logout` need the header `X-Requested-With: XMLHttpRequest`. Refresh rotates the cookie. Access tokens last 15 minutes.
- Sign-out writes a pending-logout marker (`oeja.pendingLogout`), clears local state at once, then calls logout. Failure (offline) is retried at next start, and the next sign-in waits for it.
- Sign-out waits for an in-flight refresh first, so a rotated cookie cannot outlive it.
- Cookie handling relies on React Native's Android networking forwarding cookies to `CookieManager` (XHR `withCredentials`, no `Origin` header on mobile, so CORS does not apply). **Verified by reading source, not on a device.** If a device test fails, the options (need approval) are a cookie-managing native module such as `@react-native-cookies/cookies` (dev build) or a backend option returning the refresh token in the body for native clients.

### Phone OTP (patient): removed from the UI
`LoginScreen`, `authHooks.ts` (`usePhoneLogin`), `sendPhoneOtp`, `verifyPhoneOtp`, `signInWithPhone`, `validatePhone`, `toIndianE164` and the demo `DEMO_OTP` are deleted. The shared modern-session code stays because staff 2FA and restore use it, and an older phone-signed-in patient still restores. The backend endpoints (`/auth/phone/otp/send`, `/otp/verify`) still exist and were not changed.

### Staff 2FA (Doctor, Partner, Volunteer, Admin)
| Step | Endpoint | Request | Response / errors |
|---|---|---|---|
| 1 | `POST /api/auth/login` | `{email,password}` | After the password is accepted, staff get 403 `{code:"STAFF_2FA_REQUIRED"}`. Status/active checks run after this, so a Pending staff account also reaches 2FA first. |
| 2 | `POST /api/auth/phone/staff/login` | `{email,password}` (email ≤254, password ≤72 bytes) | 200 `{challengeToken (64 hex), expiresIn:300}` and an SMS code. 401 `AUTH_INVALID`; 429 `STAFF_RATE_LIMITED` (10/email, 30/IP per hour), `OTP_COOLDOWN` (30 s), `OTP_RATE_LIMITED`, `OTP_LOCKED` (`retryAfter` ms); 400 `VALIDATION_ERROR`; 503 if Redis is down. |
| 3 | `POST /api/auth/phone/staff/otp` | `{challengeToken,otp}` | 200 `{user, accessToken}` plus the refresh cookie (access token claim `mfa:true`). 400 `OTP_INVALID` (wrong, expired and unknown are indistinguishable); 429 `OTP_LOCKED` (5 wrong codes lock 15 minutes). |

- The password exists only during the two sign-in calls. The challenge token lives in a module variable (`staffChallenge.ts`: expiry timer, `clear`), never in Zustand state, route params, storage or logs. It is cleared on success, refusal, cancel, sign-out, leaving the screen and expiry.
- The code screen shows a 5-minute timer (local timing decides "expired"). Wrong code stays on the screen. `OTP_LOCKED`, `AUTH_INVALID`, `STAFF_RATE_LIMITED` end the challenge and return to sign-in. Resend means going back and signing in again (the password is not kept).
- `runModernSignIn` (staff roles only, `STAFF_ROLES` = doctor, partner, volunteer, admin): waits for any earlier logout, validates the response shape, checks role/status, writes only the `modern` marker, keeps the access token in memory. A refused account's server session is revoked at once. A code check still running when the user leaves or signs out is dropped and its session revoked.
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
| volunteer | `VolunteerNavigator` | `VolunteerDashboard` only |
| admin | `AdminNavigator` | `AdminHome` (tabbed portal), `AdminDoctorDetail`, `AdminPartnerDetail` |
| doctor | `DoctorNavigator` | `DoctorDashboard` |
| partner | `PartnerNavigator` | `PartnerDashboard` (§8a) |

All include `NotFound`. `AccountRole = "patient" | "doctor" | "partner" | "volunteer" | "admin"`. The unhandled-action safety net opens NotFound.

Note: "Partner" in registration means an organisation (hospital/pharmacy/lab/ambulance). The patient-side `Partner` dashboard screen is a different concept (Rekha helper) and is unreachable from normal UI.

---

## 6. Registration (all real, no demo fallback)

`src/features/registration/services/registrationService.ts` (`send()` per kind; `registrationMessage` maps errors).

| Role | Endpoint | Notes |
|---|---|---|
| Patient | `POST /auth/register` | Body remapped by `patientBody`: ISO `dateOfBirth` (the app uses dd-mm-yyyy), `role`, etc. Earlier bugs: wrong endpoint `/auth/register/patient`, missing `role`, `dob` field. |
| Doctor | `POST /auth/register-doctor` (multipart) | `doctorFormData`: three real files (`medicalLicense`, `degreeCertificate`, `governmentIdProof`). Created Pending. |
| Partner | `POST /auth/register-partner` (multipart) | `partnerFormData`: contact + org text fields and two files, `governmentIdProof` (owner/driver ID) and `medicalRegistrationCert` (licence/registration). Login is created from `contactEmail` (the organisation email). Created Pending. |
| Volunteer | `POST /auth/register` with `role:"Volunteer"` | Stores the account and `skillTags` only. |

- **File handling** (`appendFile`): native uses `{uri,name,type}` parts; web needs a real Blob (a React Native file object in a browser FormData made the doctor docs look "missing"). `PickedDocument {uri,name,mimeType?}` replaces file-name strings in the contexts.
- Backend year rule for qualifications is 1980–current year; the app's `isValidYear` was aligned.
- `PartnerAccountScreen` collects contact name, role (Owner/Manager) and password; no second email.
- Post-registration the stack resets to `Welcome > EmailSignIn` (`regRouter.ts`). Review screens render `value.name` for documents.
- Backend partner type enum: Hospital, Clinic, Pharmacy, Lab, Ambulance, Chemist (`backendPartnerType`: "Multi-specialty" maps to Hospital).
- **Not stored by the backend** (collected in the wizards, not sent): partner facilities, bed capacity, vehicles, operating hours, GST, driver phone; volunteer availability, location, ID docs and selfie.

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

| Tab | What it does | Backend (all `protect` + `authorizeRoles('Doctor')`) |
|---|---|---|
| Home | Welcome, AskDoc Online/Offline toggle, stat cards: Appointments Today (not cancelled), Pending Requests (`Scheduled`), Total Patients; cards open the matching tab. | `GET /appointments/doctor-schedule`, `GET /doctors/my-patients`, `GET /doctors/profile`, `PUT /doctors/online-status {isOnline}` |
| Schedule | Appointments: Accept / Reject (asks first) / Complete. Availability: 15/30/45/60 min, per-day switch and HH:MM times (validated, end after start). | `PUT /appointments/:id/status {Accepted|Completed|Cancelled}`, `GET`/`PUT /doctors/schedule {slotDuration, availability[]}` |
| Patients | Searchable list (name, patient ID, email, phone). | `GET /doctors/my-patients` |
| Profile | Edit designation, hospital, specialization, fee, bio. | `GET`/`PUT /doctors/profile` (the server ignores empty values, so a field cannot be cleared) |

Not built (web has them): vault records and record-access requests, prescriptions, medical-records modal, the radiology "Scan Doctor Worklist" stat. Those endpoints were not verified.

---

## 8a. Partner dashboard (`src/features/partnerDashboard/`)

Replica of the web `PartnerHome` + `ManageServices`. One screen (`PartnerDashboardScreen`) with three tabs; the replaced `StaffHomeScreen` placeholder was deleted. Backend: `GET`/`PUT /partner/profile` (`protect` + `authorizeRoles('Partner')`).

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

## 9. Backend changes (all uncommitted in the web repo)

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

The web frontend file-upload bug (Blob for FormData) was fixed earlier. Other files showing as modified in the web repo (`.env.example`, `cloudinaryUploadStorage`, `package.json`, demo samples) are not from this work.

---

## 10. File map (app)

- `src/services/api/` apiClient, apiError
- `src/features/auth/` services (`authService`, `staffChallenge`), store (`authStore`), screens (`WelcomeScreen`, `StaffOtpScreen`), components (`SessionStatusView`), validation (`authValidation`, `validateOtp` kept)
- `src/features/registration/` screens (account: `CreateAccountScreen`, `EmailSignInScreen`, `ForgotPasswordScreen`; partner: `PartnerTypeScreen`, `PartnerAccountScreen`, four type folders; doctor; volunteer; patient), context (Doctor/Partner/Volunteer), navigation (`regRouter`, `registrationPaths`, `registrationRoutes`), `utils/registrationValidation.ts`, components (`UploadCard`, `PasswordRequirements`, …)
- `src/features/admin/`, `src/features/doctor/`, `src/features/partnerDashboard/`, `src/features/volunteer/`
- `src/app/navigation/` `AppNavigator`, `AuthNavigator`, `navigationTypes`, `linking`, routes
- `src/types/user.ts`, `src/store/sessionReset.ts` (`onSessionReset` clears stores on sign-out)

Routes added/changed: `EmailSignIn` (`signin`, alias `login`), `ForgotPassword`, `StaffOtp`, `PartnerAccount` (`/partner/account`), `AdminHome`, `AdminDoctorDetail:{id}`, `AdminPartnerDetail:{id}`, `DoctorDashboard`, `PartnerDashboard`. `Login`, `StaffHome` and `AdminDoctors` removed (the Doctors tab replaces `AdminDoctors`).

---

## 11. Security notes

- Passwords, OTPs, challenge tokens and tokens are never logged or stored beyond what is described; the app never extracts the refresh cookie.
- No OTP bypass: a staff session exists only after the server accepts a valid code. The app never signs in from the 403 alone.
- Client role/status checks are UX only; the backend enforces them.
- The first login step reveals that an email/password pair is a staff account (backend design).
- Organisation policy for this repo: never put lists of customer PII in chats; use clearly fabricated test personas; do not upload customer data received through secure channels (SFTP, Box, secure email). Employee names are allowed.
- Never commit secrets or any `.env*` file (the repository security scan fails the PR).

---

## 12. Verification status and pending tests

- Every phase: `npx tsc --noEmit` passes and `npx expo export --platform android` succeeds. Backend: auth suite 23/23; full suite 126/128 with the same 2 pre-existing failures.
- No automated tests exist in the app (no runner), and nothing was run end to end because no backend URL was configured in the build. All flows are reviewed, **not executed**.

Device/runtime tests still to do:
- **Cookie persistence (the key one):** staff sign-in, kill and relaunch, session should restore via refresh with no login flash. Also the first refresh after 15 minutes.
- Email login for Patient; Pending/Rejected/inactive accounts refused with no tokens left; 429, offline, timeout, unset base URL.
- Staff: wrong code, five wrong codes (lockout alert), expired code, leaving the code screen mid-verify, double-tap Verify, quick sign-out/sign-in, Admin and Pending accounts.
- Sign-out online and offline (pending-logout retry), then relaunch.
- Registration: patient, doctor (3 documents accepted on native and web), partner (all four types, with duplicate email/phone and bad phone formats), volunteer; check no orphan login remains after a failed partner registration.
- Admin approve/reject for a doctor and a partner; the approved account can then sign in.
- Forgot password end to end (code in the backend console), including cooldown.
- Doctor dashboard against real data: toggle online, accept/reject/complete, save availability and profile.
- Deep links `/signin`, `/login`, a bad path on web.

---

## 13. Known limitations and risks

1. Cookie persistence on device is unverified (§4).
2. Lost refresh response: if the server rotates the cookie but the reply never arrives, the next refresh counts as replay and revokes all of that user's sessions. A short backend replay-grace window would fix it (proposal only).
3. A failed offline logout leaves the server session alive until retried; signing in again first replaces the cookie so the old session can no longer be revoked (expires within 30 days).
4. Legacy email-login JWTs cannot be revoked. **Patient 2FA is not enforced.** To enforce it, the backend needs: `POST /auth/login` must stop issuing patient tokens and return a code such as `PATIENT_2FA_REQUIRED`; a password-bound patient challenge and verify flow like staff; a verified phone on every patient account; retire the stateless legacy tokens; a rate limit on the patient challenge. The app change afterwards is small (handle the new code like `STAFF_2FA_REQUIRED`, allow Patient in `runModernSignIn`).
5. Forgot password needs a usable registered phone number.
6. Volunteer, partner and driver data beyond the basics is not stored by the backend; the volunteer dashboard is not connected. The Partner dashboard (§8a) has no service-request queue because the backend has none.
7. Doctor profile fields cannot be cleared (backend ignores empty values). The Doctor dashboard omits vault, prescriptions and the radiology worklist.
8. Admin features beyond partner/doctor verification are not built.
9. Payments (Razorpay/UPI) need a native module and an EAS dev client; push notifications and real-time (FCM/websocket), `expo-location` for SOS and volunteer GPS, and local notifications are not set up.
10. Compliance: health data, ABHA and identity documents are involved. Define consent, retention and encryption with the backend (DPDP Act / ABDM) before real data. The README marks this as a prototype.
11. Unverified-at-merge build history: run `npm install`, typecheck and an on-device build in CI as part of hardening. CI today only checks branch names, a secrets scan and a hello-world job.
12. Suggested integration order for the rest: read-only patient data via React Query (profile/family, notifications, hospitals, vault list, scan cases); transactional flows (Rekha booking and payment, scan upload and payment); role dashboards (volunteer, partner), SOS, reminders, push; production hardening (crash reporting, tests, CI typecheck).
