# OejaScan integration report

See `OEJASCAN_API_MAPPING.md` for the backend contracts.

## Final workflow

Patient/scan details → files → review screen (`ScanConsentScreen`) → case created for a server quote → payment step → centre-link/file uploads → consent submission → case tracking → signed report and Vault.

## Payment

- **Verified Razorpay hold** (backend `services/scanPayment.service.js`) applies only when the server reports `paymentAvailable` (Razorpay keys, public HTTPS URL, manual capture). Not configured or tested live here.
- **Razorpay demo checkout** applies when the server has no verified payment and the build is a dev build or sets `EXPO_PUBLIC_ENABLE_DEMO_PAYMENTS=true` (`src/config/env.ts`). The patient picks UPI, card or net banking, submission is blocked until the simulated payment succeeds, and no money moves. The case, files and consent still go to the real backend. The demo payment is not stored in the database.
- After submission, the case screen offers a **demo receipt PDF** ("This is a system-generated receipt." footer). Receipts are held in memory for the session only.

## Real-time data

The backend has no patient case socket events. The app polls the case list and detail (`LIVE_REFRESH_MS`), refetches when the app returns to the foreground, and stops polling when a case is closed or delivered.

## Changed in this step

`ScanConsentScreen.tsx`, `ScanStatusScreen.tsx`, `scanStore.ts`, new `scanReceipt.ts`, `env.ts`.

## Testing

- `tsc --noEmit`: only the existing `DoctorSchedulePanel.tsx` error.
- Android export with `--no-bytecode` succeeds. The default export fails here because `hermesc` is missing from this machine.
- Backend `tests/oejascan.blueprint.test.js`: 10 of 10 pass.
- **Not run:** end-to-end test on a running backend and device. Codex was stopped before its runtime test. Live Razorpay, real uploads at scale and ABDM are unverified.

## Manual test

1. Start the backend (port 5001) with MongoDB and Redis, then the app.
2. Sign in as a patient and open OejaScan → Start new case.
3. Fill details, add a DICOM or film photo, then tap Prepare case quote.
4. Pick a demo payment method, tap Simulate payment, accept clinical consent and tap Submit case.
5. On the case screen, check the timeline, download the demo receipt and use Refresh status.
