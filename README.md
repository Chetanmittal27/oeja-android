# Oeja Mobile (ओएजा)

A bilingual (English / हिंदी) family healthcare companion built with **React Native, Expo and TypeScript**.

| Product       | What it does                                                     |
| ------------- | ---------------------------------------------------------------- |
| **OejaRekha** | Book a verified helper who meets a family member at the hospital |
| **OejaScan**  | Upload a scan and get a radiologist's second opinion             |
| **OejaVault** | Family health records, linked with ABHA                          |
| **OejaCare**  | Symptom check, medicine reminders, emergency SOS                 |

> **Prototype notice.** OTP, payments, uploads, ABHA, calls and notifications are **not connected to live services**. All names, prices and medical details are sample data. Do not use real patient data until a secure backend and the required compliance reviews are in place.

---

## 1. Quick start

You need **Node.js 18 or newer** and a terminal opened in the folder that contains `package.json`.

```bash
npm install
npm run web          # browser at http://localhost:8081
npm start            # QR code: scan with Expo Go (same Wi-Fi)
npm run android      # Android emulator / device
npm run ios          # iOS simulator (macOS only)
npm run start:clear  # start with a cleared cache if screens look stale
npm run typecheck    # TypeScript check (should print nothing)
```

There is no `babel.config.js`: Expo applies its own Babel preset. Add one only if a library needs a plugin (for example `react-native-reanimated`).

### Demo sign-in

1. Pick **English** or **हिंदी** on the Welcome screen.
2. Enter any valid 10-digit Indian mobile number starting with 6-9 and tap **Send OTP**.
3. The demo code fills in by itself. Tap **Verify & continue**.

### Registration and email sign-in

The Login screen now also offers **Sign in with email** and **Create account**.

- **Create account** opens a role picker: *Patient* (finishes on the same screen), *Volunteer*, *Doctor* and *Partner* (hospital, pharmacy, lab, ambulance), each with its own step-by-step wizard.
- **Sign in with email** accepts any well-formed email and a password while the demo is on (`__DEV__` or `EXPO_PUBLIC_ENABLE_DEMO_AUTH=true`). A release build refuses it until the backend is connected.
- A newly registered **volunteer** is signed in and lands on the volunteer dashboard. Patients, doctors and partners return to the email sign-in.
- All registration code lives in `src/features/registration/`. The one place to connect the MERN backend is `src/features/registration/services/registrationService.ts` (and `signInWithEmailDemo` in `src/features/auth/store/authStore.ts`).

See `docs/MERGE_NOTES.md` for the full change log, folder map and how to add a screen.

The app always starts on **Welcome**. To skip Welcome and Login while developing, create a `.env` file containing `EXPO_PUBLIC_SKIP_LOGIN=true`. Delete the line (or the file) and restart with `npm run start:clear` to get the normal flow back.

---

## 2. How the app works

![How the app works: the layers](docs/diagrams/2-how-it-works.png)

Each layer talks only to the one below it:

1. **`App.tsx`** installs the Hindi patch, wraps the app in providers and renders the navigator.
2. **Providers** give every screen safe-area insets, the crash screen and the data cache.
3. **Navigation** shows the Auth stack (signed out) or the Signed-in stack (signed in).
4. **Screens** show the UI and call a store or service, never the server directly.
5. **Stores and services** hold in-memory state and (sample) data.
6. **Safety checks** validate and clean every input before it is stored.

---

## 3. The user journey

![App flow](docs/diagrams/1-app-flow.png)

Example user: **Sunita Sharma**, who manages her husband Ramesh's care.

| Step          | Screens                                  | What happens                                                                                                     |
| ------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Start         | Welcome                                  | Choose English or Hindi; the choice is saved on the phone                                                        |
| Sign in       | Login                                    | Phone number, then OTP; on success `isAuthenticated` becomes `true` and the navigator swaps to the signed-in app |
| Home          | Home, Notifications                      | Quick actions, family switcher, notification list                                                                |
| Book a helper | Book Rekha → Payment → Tracking → Rating | Pick member, hospital, date, time and notes; see price + GST; demo payment; follow the visit                     |
| Scan opinion  | Scan Home → Upload → Consent → Report    | Choose scan type, add files and reason, review consents, open the report                                         |
| Records       | Vault, Record, ABHA                      | Sample health records (screenshots blocked)                                                                      |
| Account       | Profile, Family, Privacy, Plans          | Language, family permissions, consents                                                                           |
| Log out       | Profile → Log out                        | All in-memory data is wiped and the app returns to Welcome                                                       |

---

## 4. Login and security, step by step

![Login and security](docs/diagrams/5-login-and-security.png)

| Area         | What is in place                                                                                                                                            |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone        | 10 digits starting 6-9, obvious fakes such as `9999999999` rejected, `+91` / `0` prefixes handled when pasting                                              |
| OTP          | 6 digits, expires after 5 minutes, works once, 5 wrong codes lock for 1 minute, max 3 code requests per 10 minutes                                          |
| Demo login   | Works only in development, or in a build with `EXPO_PUBLIC_ENABLE_DEMO_AUTH=true` (set for `development` and `preview` in `eas.json`, **not** `production`) |
| Input        | Control and invisible characters stripped, length limits, names validated, family size capped, children always flagged as minors                            |
| Session data | Log out, or 5 minutes in the background, clears bookings, scan details, family list and cached queries; the phone number is kept masked (`98•••••047`)      |
| Screens      | Vault, ABHA, scan report, scan upload and symptoms block screenshots and screen recording                                                                   |
| App switcher | The Oeja logo covers the app whenever it is not in the foreground                                                                                           |
| Storage      | `secureStorage` (Keychain / Keystore) for secrets; `preferencesStorage` refuses sensitive-looking keys; Android backup is off                               |
| Logging      | `logger` redacts phone numbers, OTPs and personal fields and prints nothing in release builds                                                               |
| Errors       | `ErrorBoundary` shows a safe screen and never shows technical details                                                                                       |
| Config       | API URL must be `https://`; developer tools (Route Explorer, skip-login) are off in production                                                              |

These are client-side guards and can be bypassed in a modified app. The backend must enforce authentication, OTP limits, authorisation, price calculation and payment verification.

---

## 5. Data flow

![Data flow](docs/diagrams/4-data-flow.png)

| Store          | Holds                                       | Cleared on log out      |
| -------------- | ------------------------------------------- | ----------------------- |
| `authStore`    | who is signed in (masked phone)             | yes                     |
| `bookingStore` | member, hospital, date, time, notes, coupon | yes                     |
| `scanStore`    | scan type, reason, consent toggles          | yes                     |
| `familyStore`  | family members                              | yes                     |
| `uiStore`      | language                                    | no (saved on the phone) |

- Log out calls `authStore.signOut()` → `resetSessionData()`, which resets every store that registered with `store/sessionReset.ts` and clears the React Query cache.
- The only value written to disk is the language (`oeja.language`).
- Demo data (hospitals, days, notifications, records) lives in each feature's `services/` file. Replace those functions with real API calls later; the stores and screens stay the same.

---

## 6. Project structure

![Folders and files](docs/diagrams/3-folders-what-is-what.png)

```
App.tsx                      entry: providers, navigator, privacy cover
assets/                      app icon, adaptive icon, splash, favicon
docs/diagrams/               the diagrams used in this README
src/
  app/
    navigation/              navigators, route registry (routes.ts), web links, useOpenRoute
    providers/               React Query, theme, error boundary wiring
  assets/images/             in-app images (logo)
  components/
    ui/  kit/  layout/       shared UI building blocks
    feedback/                ErrorBoundary
  config/                    env.ts (build flags), security.ts (limits)
  constants/
  features/                  one folder per product area
    <feature>/
      screens/               screens of that feature
      services/              sample data (later: API calls)
      hooks/  validation/  types/  store/
    auth  home  rekha  scan  vault  care  profile  partner  system (NotFound)  dev
  i18n/                      Hindi dictionary + translation helpers
  security/                  sanitising, rate limits, secure storage, logger, privacy cover
  services/                  shared infrastructure (alerts, storage)
  store/                     global state (language) + sessionReset
  theme/  types/  utils/
```

Rules of thumb: a screen lives in its feature; shared UI goes in `components/`; anything about safety goes in `security/`. Import with the `@/` alias (`@/features/rekha/store/bookingStore`), never long `../../` chains.

### Key files

| File                                        | Job                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| `src/app/navigation/routes.ts`              | The single list of every signed-in screen (name, component, web path, sensitive flag) |
| `src/app/navigation/AppNavigator.tsx`       | Chooses Auth or Signed-in stack; unknown navigation opens NotFound                    |
| `src/app/navigation/useOpenRoute.ts`        | Safe "open screen by name" used across screens                                        |
| `src/features/auth/services/authService.ts` | Demo OTP logic with limits (replace with real API)                                    |
| `src/features/auth/store/authStore.ts`      | Signed-in state                                                                       |
| `src/store/sessionReset.ts`                 | Lets log out wipe every store                                                         |
| `src/security/*`                            | Sanitising, limiters, secure storage, logger, privacy cover, screenshot block         |
| `src/i18n/hiDictionary.ts`                  | Hindi text (English string → Hindi string)                                            |
| `src/config/security.ts`                    | All limits in one place (OTP, timeouts, text lengths)                                 |

---

## 7. Navigation and "not found"

- Every screen is registered once in `routes.ts`; the navigator, web links and the route check all read from it.
- A web address that matches nothing opens the **NotFound** screen (`NotFound: "*"` in `linking.ts`).
- `useOpenRoute()` checks the name; an unknown name opens NotFound.
- Any other `navigation.navigate("Typo")` is caught by `onUnhandledAction` in `AppNavigator.tsx` and also opens NotFound.

### Adding a screen

1. Create it in `src/features/<feature>/screens/`.
2. Add one line to `routes.ts` (set `sensitive: true` if it shows medical data).
3. Add the name to `AppStackParamList` in `navigationTypes.ts`.

---

## 8. Hindi translation

- `src/i18n/hiDictionary.ts` holds the Hindi text; `hiSystemStrings.ts` adds the not-found, error and security messages.
- `translate.ts` handles names, counts, prices, dates and times; `installI18n.ts` is imported first in `App.tsx` and patches every `<Text>` and `<TextInput placeholder>`.
- Text that is not in the dictionary stays in English. To translate new text, add a line to `hiDictionary.ts`.

---

## 9. Moving to production

Replace the demo pieces, keeping the stores and screens:

1. **Auth:** real OTP endpoints and server-side verification in `authService.ts`; keep tokens in `secureStorage`.
2. **Data:** swap the functions in each `services/*.ts` file for real API calls (React Query hooks already exist for notifications).
3. **Payments:** create the order and verify the payment on the backend; never trust the client price.
4. **Uploads:** add a file picker and secure upload for scans.
5. **Backend rules:** authorisation per family member, OTP limits, audit of consents.
6. **Release:** set only `production` env values in `eas.json`; supply a high-resolution logo for store icons.

---

## 10. Troubleshooting

| Problem                                 | Fix                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| App opens on Home instead of Welcome    | Remove `EXPO_PUBLIC_SKIP_LOGIN=true` from `.env`, then `npm run start:clear`                                                |
| Stale screens or old behaviour          | `npm run start:clear`                                                                                                       |
| "Sign-in isn't available in this build" | Release build without the demo flag: expected for `production`; set `EXPO_PUBLIC_ENABLE_DEMO_AUTH=true` for a preview build |
| Package version warnings                | `npx expo install --check`                                                                                                  |
| Type errors after pulling changes       | `npm install`, then `npm run typecheck`                                                                                     |

## Healthcare safety

- Validate permissions on the backend, not only in the UI.
- Never log OTPs, tokens or medical records; use HTTPS and secure session storage.
- Do not present sample scan findings or symptom text as a diagnosis, and do not imply demo SOS buttons contact emergency services.
