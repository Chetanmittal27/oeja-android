# Oeja SwasthSetu — Merge Notes

Registration project (`OejaSwasthSetu-App-dev`, Expo Router, SDK 57) merged into the main app
(`oeja-sorted-final`, React Navigation, SDK 54). This file records what was decided, what changed,
how the app is wired now, and what is still open.

---

## 1. Verification status (read this first)

| Check | Result |
| --- | --- |
| Every `.ts` / `.tsx` file parses (155 files) | Pass |
| Every `@/…` and relative import resolves to a real file | Pass |
| Every named / default import exists in the file it points to | Pass |
| All 26 registration route names exist in the route table, the screen map and `AuthStackParamList` | Pass |
| Every `router.push/replace` path used by a screen exists in the route table | Pass |
| `npm install`, `npm run typecheck`, `expo start`, running on a device or browser | **Not run.** The build environment had no network access, so dependencies could not be installed. |

So the structure and wiring are checked, but nobody has run this build yet. Do the setup in section 8
and fix anything the TypeScript compiler reports. Expect small things (a prop type, a version number), not structural ones.

---

## 2. Decision: which project is the base

The **main app** is the base. Reasons:

- It has the shared infrastructure the registration project lacks: theme tokens, bilingual (English / हिंदी) text patch,
  secure storage, logger with redaction, rate limiting, screen-capture protection, error boundary, session reset.
- It is on a lower SDK (54) with React Navigation. Moving it to Expo Router / SDK 57 would have touched all 60+ of its screens.
- Porting the registration screens to React Navigation touched only the *navigation calls*, not the forms.

All 26 registration screens, the volunteer dashboard and 19 shared components were ported **into** the main app under `src/features/registration/`.
The registration project's Expo-Router shell (`app/_layout.tsx`, `app/index.tsx`, `onboarding`, layouts, template components) is not part of the merged app.

---

## 3. Final folder structure

```text
oeja/
├─ App.tsx                              imports i18n (now incl. registration strings), providers, navigator
├─ app.json                             + scheme "oeja", + datetimepicker & image-picker plugins
├─ package.json                         + datetimepicker, expo-document-picker, expo-image-picker
├─ env.example                          sample variables (copy to .env locally; .env is git-ignored)
├─ assets/                              icon, adaptive icon, splash, favicon (your logo)
├─ docs/MERGE_NOTES.md                  this file (docs/APP_README.md is the app README)
└─ src/
   ├─ app/
   │  ├─ navigation/
   │  │  ├─ navigationRef.ts            NEW  one shared navigation ref
   │  │  ├─ AppNavigator.tsx            CHANGED  uses the shared ref; volunteers start on their dashboard
   │  │  ├─ AuthNavigator.tsx           CHANGED  Welcome, Login + all registration screens, inside RegistrationProviders
   │  │  ├─ navigationTypes.ts          CHANGED  + 26 auth routes, + VolunteerDashboard
   │  │  ├─ linking.ts                  CHANGED  + web URLs for the registration screens
   │  │  ├─ routes.ts                   CHANGED  + VolunteerDashboard (signed-in stack)
   │  │  └─ (MainTabNavigator, useOpenRoute unchanged)
   │  └─ providers/                     unchanged
   ├─ features/
   │  ├─ auth/                          Welcome + Login (mobile OTP)
   │  │  ├─ screens/LoginScreen.tsx     CHANGED  + "Sign in with email" and "Create account" links
   │  │  └─ store/authStore.ts          CHANGED  + role, signInWithEmailDemo, signInAfterRegistration
   │  ├─ registration/                  NEW  everything ported from the registration project
   │  │  ├─ components/                 FormFooter, Dropdown, SuccessModal, StepProgress, FieldError,
   │  │  │  ├─ partner/                 PasswordRequirements + partner/ and volunteer/ widgets
   │  │  │  └─ volunteer/
   │  │  ├─ context/                    Doctor / Partner / Volunteer contexts + RegistrationProviders
   │  │  ├─ hooks/useRegistrationSubmit.ts   single-flight submit + error alert
   │  │  ├─ navigation/
   │  │  │  ├─ registrationPaths.ts     ONE table: route name, legacy path, web URL
   │  │  │  ├─ registrationRoutes.tsx   route name -> screen component
   │  │  │  └─ regRouter.ts             router.push/replace/back shim on React Navigation
   │  │  ├─ screens/
   │  │  │  ├─ account/                 CreateAccountScreen, EmailSignInScreen
   │  │  │  ├─ doctor/                  basic info, professional, clinic, documents
   │  │  │  ├─ volunteer/               skills, identity, review
   │  │  │  └─ partner/                 PartnerTypeScreen + hospital/ pharmacy/ lab/ ambulance/ (4 steps each)
   │  │  ├─ services/registrationService.ts   THE place to connect the MERN API
   │  │  └─ utils/registrationValidation.ts
   │  ├─ volunteer/screens/VolunteerDashboardScreen.tsx   NEW  post-login volunteer screen (was `(volunteer-app)/dashboard`)
   │  └─ home, rekha, scan, vault, care, profile, partner, dev, system   unchanged
   ├─ i18n/hiRegistrationStrings.ts     NEW  Hindi text for sign-in / create-account / shared buttons
   ├─ theme/colors.ts                   CHANGED  + inputBg, placeholder tokens
   └─ types/user.ts                     CHANGED  + role
```

Naming rule used: screens are `<Area><Step>Screen.tsx` with **named exports** (same as the main app), shared widgets keep default exports.

---

## 4. App flow after the merge

```text
SIGNED OUT (AuthNavigator)
Welcome (language)
  └─ Login (mobile + OTP) ──────────────► signed in (patients, role "patient")
       ├─ Sign in with email ─ EmailSignIn ► signed in
       │       └─ "Forgot? Use OTP" ─► Login
       └─ Create account ─ CreateAccount
            ├─ Patient   (same screen) ──► success ─► EmailSignIn
            ├─ Volunteer (same screen) ─► VolunteerSkills ─► VolunteerIdentity ─► VolunteerReview ─► signed in ─► VolunteerDashboard
            ├─ Doctor    ─► DoctorBasicInfo ─► DoctorProfessional ─► DoctorClinic ─► DoctorDocuments ─► success ─► EmailSignIn
            └─ Partner   ─► PartnerType ─┬─ Hospital:  Organization ─ Facilities ─ Documents ─ Review
                                         ├─ Pharmacy:  Organization ─ Services ─ Documents ─ Review
                                         ├─ Lab:       Organization ─ Services ─ Documents ─ Review
                                         └─ Ambulance: Organization ─ Fleet ─ Documents ─ Review ──► EmailSignIn

SIGNED IN (SignedInNavigator)
MainTabs (Home, Scan, Rekha, Vault, Profile) + all existing stack screens + VolunteerDashboard
Log out / dashboard sign-out ─► wipes session data ─► Welcome
```

How the two navigation styles were joined: the registration screens still call `router.push("/doctor/basic-info")`.
`regRouter.ts` looks the path up in `registrationPaths.ts` and dispatches the matching React Navigation action.
Finishing a registration calls `router.replace("/signin")`, which resets the stack to `Welcome → Login → EmailSignIn`.
Unknown paths are logged and ignored, never a crash.

State: the three wizards keep their answers in contexts provided once by `RegistrationProviders` around the auth stack.
Signing in unmounts the auth stack, so unfinished answers (including passwords) are discarded.

---

## 5. Theme: registration now uses the main app's look

All hard-coded hex colours in the ported files were replaced with tokens from `src/theme/colors.ts`.

| Registration colour | Main-app token | Value |
| --- | --- | --- |
| `#0047AB` (primary blue) | `colors.primary` | `#2C5FA8` |
| `#1a1a2e` (text) | `colors.text` | `#10203F` |
| `#F4F7FB` (page) | `colors.background` | `#F3F5FA` |
| `#0F9D6C` (success green) | `colors.success` | `#178A54` |
| `#D64545` / `#FDF3F3` (error) | `colors.danger` / `dangerLight` | `#D63B3B` / `#FDECEC` |
| `#e5e8ec` (borders) | `colors.border` | `#E1E9F6` |
| `#eef0f3` (dividers) | `colors.line` | `#E6EBF4` |
| `#EAF1FB` (selected tint) | `colors.surfaceMuted` | `#EAF1FC` |
| `#132A5C` (dark button) | `colors.navy` | `#0F2257` |
| greys `#555 #666 #777 #888` | `colors.slate` / `colors.muted` | `#566580` / `#6B7A94` |
| `#999 #aaa` (placeholders, icons) | `colors.placeholder` (new) | `#9AA6BC` |
| `#FAFBFC` (input fill) | `colors.inputBg` (new) | `#F8FAFE` |

Only white, black shadows and the Google red are left as literals. The logo (`favicon.png` you sent is identical to
`assets/favicon.png`; the larger `oeja-logo.jpg` is used on screens) now shows on Email Sign-in instead of the medkit icon.
Brand text changed from "Swasthsetu" to "Oeja SwasthSetu" and the footer year to 2026.

Not restyled: the layout of the registration forms (card shapes, spacing, uppercase labels). They keep their original
structure, only the colours are shared. Re-skinning them to the exact Login look is a design task, not a merge task.

---

## 6. Behaviour changes and bugs fixed while merging

| # | Was (registration project) | Now |
| --- | --- | --- |
| 1 | Sign-in "Forgot?" pushed `/forgot-password`, a screen that never existed | Opens the mobile OTP login (a working recovery path) |
| 2 | Hospital review "Edit" used paths like `./src/app/partner/hospital/facilities` (would have failed) | Fixed to real routes |
| 3 | `console.log` printed the **password** on sign-in and patient sign-up | Removed. Nothing is logged except a redacted "submitted (demo)" line |
| 4 | Biometric button marked the user as signed in with **no stored session** (an auth bypass once a real backend exists) | Removed with `expo-local-authentication`. Re-add after tokens are stored securely |
| 5 | Tapping *Doctor* or *Partner* on Create Account left that chip selected over the patient form when coming back | Role only changes for Patient / Volunteer |
| 6 | Volunteer review → "Edit basic information" opened an **empty** patient form | Opens as Volunteer with the answers pre-filled (`CreateAccount` param `role: "volunteer"`) |
| 7 | Submit buttons could be tapped repeatedly | Single-flight `useRegistrationSubmit`; button shows "Please wait…" |
| 8 | Success screens left stale answers in memory | Contexts are reset after a successful submit |
| 9 | Sign-in success modal went nowhere | Signing in switches the app to the signed-in navigator |
| 10 | Volunteer finished → `/(volunteer-app)/dashboard` | Volunteer is signed in and starts on `VolunteerDashboard`; its back arrow is now Sign out |

Not carried over on purpose:

- **Onboarding carousel** (`onboarding.tsx`): its marketing copy (book doctors, AskDoc) does not match the Oeja
  Welcome screen. Welcome → Login remains the entry. Say the word and it can be added back as a first-run screen.
- Expo template files (`app-tabs`, `animated-icon`, `themed-*`, `web-badge`, `external-link`, `hint-row`, `collapsible`, `reset-project`), the old theme file, `.claude`, `.github`, `.vscode`, `AGENTS.md`.
- Expo Router, expo-splash-screen, expo-symbols, reanimated and the other SDK-57 packages (nothing ported uses them).

---

## 7. What is real and what is still a demo

| Area | State |
| --- | --- |
| All screens, navigation, validation, wizards, review pages, success flows | Working in the app (once installed, see §1) |
| Mobile OTP login | Demo (code `482917`), unchanged from the main app |
| Email + password sign-in | Demo: any valid email + non-empty password. Blocked in release builds |
| Patient / Doctor / Partner / Volunteer **submit** | Demo: waits 0.7 s, reports success, sends nothing. Blocked in release builds |
| File pickers (documents, selfie) | Real device pickers; the chosen file **name** is stored, files are not uploaded |
| Volunteer dashboard | Static sample assignment; GPS button is simulated |
| Hindi | Sign-in, create-account and shared buttons translated; wizard bodies fall back to English |
| Google sign-in | Button shows "Coming soon" |

---

## 8. Setup

```bash
cd oeja
npm install                                # also updates package-lock.json for the 3 new packages
npx expo install --check                  # confirms every Expo package matches SDK 54 and offers fixes
npm run typecheck                         # should print nothing; send me any errors
npm run start:clear                       # then press w (web), a (Android) or scan the QR in Expo Go
```

The three packages added, with the versions Expo SDK 54 normally ships (confirm with `expo install --check`):
`@react-native-community/datetimepicker 8.4.4`, `expo-document-picker ~14.0.7`, `expo-image-picker ~17.0.8`.
The date-picker and image-picker plugins are declared in `app.json`, so a **development build** (not plain Expo Go) is the safe way to test the selfie camera.

Smoke test, 5 minutes: Welcome → English → Login → *Create account* → Patient (fill, submit → success → email sign-in)
→ sign in with that email → Home; log out; repeat for Volunteer (should land on the dashboard), Doctor and one Partner type.

---

## 9. Connecting the MERN backend

1. `registrationService.ts`: replace the body of `send()` with real requests (suggested routes are in the file header). Use `multipart/form-data` for documents and the selfie.
2. `authStore.ts`: replace `signInWithEmailDemo` and `signInAfterRegistration` with calls that return a session; keep tokens in `src/security/secureStorage.ts`, never in the store.
3. Add a real endpoint for OTP in `features/auth/services/authService.ts` (the demo guards there say what the server must enforce).
4. Decide the account model: registration collects **email + password**, login uses **mobile + OTP**. Link them server-side (one user, both identifiers) or drop one path.
5. Doctor and partner accounts need an approval state; sign-in should show "pending verification" until approved. No doctor/partner home screen exists yet — they currently sign in to the patient app.
6. Keep `env.demoAuthEnabled` false in production (`eas.json` already does this).

---

## 10. Adding or changing a registration screen

1. Create `src/features/registration/screens/<area>/<Name>Screen.tsx` with a named export.
2. Add one row to `registrationPaths.ts` (`name`, `legacy`, `path`).
3. Add the route name to `AuthStackParamList` in `navigationTypes.ts`.
4. Add `Name: NameScreen` to the map in `registrationRoutes.tsx` (the compiler refuses a missing entry).
5. Use `router.push("/legacy-path")` from `regRouter` in the previous screen.

---

## 11. Known gaps and suggested next steps

- Run the install and typecheck (section 8) and fix whatever it reports.
- Registration headers use a fixed top padding (55 px) from the original; wrapping them in the main app's `Screen` / safe-area handling would be cleaner on devices with unusual notches.
- Translate the wizard screens to Hindi: add entries to `src/i18n/hiRegistrationStrings.ts`.
- Remember-me (30 days) is only a checkbox today; it needs the token work in §9.
- `package-lock.json` does not list the 3 new packages until `npm install` updates it; commit the updated file.
