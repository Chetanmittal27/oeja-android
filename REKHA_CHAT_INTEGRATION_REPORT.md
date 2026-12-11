# Oeja Rekha chat integration

## What changed

The Android and Expo Web Booker app and the Service Person’s web dashboard share the existing Rekha conversation stored against the booking ID in MongoDB. The Android app previously embedded a polling-only message list in Visit Details. It lacked service-start gating, private attachment previews, unread counts, and QR approval. The worker dashboard could submit QR requests but could not read or reply to the conversation. The existing Booker web screen also labeled a recorded approval as a direct payment and generated its own payment reference. Both web screens now use the same booking chat component.

The dedicated Booker screen is available from My Rekha Bookings, tracking, visit details, and booking-specific notifications. Tracking opens chat on a service-start transition while the Booker is viewing the booking. The chat displays the assigned worker’s published name and photo when available, the booking reference, the backend visit status, and a shortcut to visit details. It uses timestamped bubbles, recorded timeline events, a multiline composer, suggested replies, unread indicators, and pending payment counts. Suggested replies fill the composer for review before sending. Visit Details continues to handle emergencies, complaints, billing details, and shift handover.

## Lifecycle and authorization

- A confirmed booking with an assigned worker becomes writable after backend meeting-code verification and a stored service-start timestamp. This supports both the current `checked_in → met_patient` flow and the verified `checked_in → in_progress` flow. The app does not infer activation from clocks, arrival estimates, or payment screens.
- The original Booker and current assigned worker can access that booking’s conversation. Existing Admin support access remains available. General family delegation can still use tracking where policy allows it.
- The server serializes message and QR writes against the booking document in a MongoDB transaction. A worker who has been replaced loses access to history, downloads, and writes. A pending request from a previous worker cannot be approved after reassignment. The Booker can review it and report or reject it during the active visit.
- Completed and cancelled visits that had started retain authorized history in read-only mode. Older completed records with a recorded start can still display their history even if a verification timestamp was absent in the original data.
- Messages are persisted on the server. The mobile client scopes its in-memory React Query entries to the signed-in account and uses the existing cache reset on logout. Document access is rechecked at download time.

## API and real-time contract

REST paths below are relative to `/api`.

| Method and path | Behavior |
| --- | --- |
| `GET /rekha/bookings/:bookingId/chat` | Returns chat mode, visit status, the latest 50 messages, unread IDs and counts, pending QR count, and an older-message cursor. Pass `before=<nextCursor>` for an earlier page. |
| `POST /rekha/bookings/:bookingId/chat` | Sends a JSON text message or a multipart message with an `attachment` and optional `qrImage`. A worker’s multipart QR request carries JSON in `qrPayment`. Clients reuse the same `Idempotency-Key` when retrying a send. |
| `POST /rekha/bookings/:bookingId/chat/read` | Marks the current recipient’s notifications for up to 50 supplied message IDs as read. |
| `POST /rekha/bookings/:bookingId/chat/:messageId/qr-action` | Records `approve`, `reject`, or `flag_fake_qr`; the current worker can use multipart `attach_receipt` with the `receipt` field. |
| `GET /rekha/bookings/:bookingId/chat/:messageId/files/:part` | Authenticated download for `attachment`, `qr`, or `receipt`. |
| `GET /rekha/bookings/:bookingId/timeline` | Supplies the mobile conversation with recorded booking milestones, including assignment, meeting-code verification, start, hospital progress and completion. |
| `GET /rekha/bookings`, `GET /rekha/bookings/:bookingId`, `GET /rekha/helpers/assignments` | Expose chat availability or unread metadata alongside existing booking and worker assignment data. |
| `GET /notifications`, `PUT /notifications/:id/read` | Use the existing account notification store for chat readiness and incoming messages. |

The clients authenticate their Socket.io connection and join only their own account room via the existing `join` event. `rekha:chat_message` and `rekha:qr_updated` signal a booking change without carrying message content. Clients re-read through the authorized REST API. `rekha:status_update` and `rekha:shift_handed_over` refresh booking state. The existing `notification` event prompts the recipient to refresh the notification list. The booking-room join now checks participant authorization. The chat uses account-room events and controlled 12-second foreground polling as a fallback. Reconnection triggers a fresh fetch. Both chat clients also reload any history the user has opened, so a QR decision updates even when its card is on an earlier page. Read counts come from server-confirmed state.

## Payment decisions and attachments

- The worker submits the payee, amount, purpose, and a QR image or matching UPI details, with an optional supporting image or PDF. Where provided, the UPI payment address is displayed for review. The Booker can preview the QR image, approve or reject the request, or report it as suspicious. One pending request accepts one decision, including when two requests race. Reporting creates the existing Ops complaint atomically.
- The stored legacy status code `approved_paid` means the request was approved. The interfaces display **Approved** and identify settlement as unverified. The QR decision endpoint does not call a UPI or Razorpay provider, create a Rekha payment, or confirm a transfer. Booking checkout continues through the existing booking payment flow.
- Chat files use the existing private Vault storage adapter. The server accepts JPEG, PNG, and PDF files up to 10 MB each, checks their file signatures, and streams them only after checking the authenticated user, booking, and message. Responses carry `private, no-store`. URLs supplied by chat clients are rejected. The Booker can select files and gallery images and can take a photo on supported native platforms. Supported uploads show progress and can be retried with the same send key. Images preview in chat. Browser clients can preview PDFs, and the Android client can save PDFs to a user-selected folder.
- Historical messages remain visible. Legacy records that point only to external attachment URLs require migration into private storage before their files can be exposed through this chat.

## Main source files

- Expo app, `src/features/rekha/screens/RekhaChatScreen.tsx`, `src/features/rekha/components/RekhaChatAttachment.tsx`, `src/features/rekha/hooks/rekhaChatHooks.ts`, `src/features/rekha/services/rekhaChatService.ts`, and `src/features/rekha/types/rekhaChatTypes.ts`.
- Expo entry points, `RekhaBookingsScreen.tsx`, `RekhaTrackingScreen.tsx`, `RekhaVisitActionsScreen.tsx`, the patient navigator, and Notifications.
- Web client, `frontend/src/components/rekha/BookingChat.jsx`, `frontend/src/pages/HelperDashboard/HelperHome.jsx`, `frontend/src/pages/PatientDashboard/RekhaBookingDetailsPage.jsx`, and `frontend/src/services/rekha.service.js`.
- Backend, `backend/services/rekhaChat.service.js`, `backend/controllers/rekhaOperations.controller.js`, `backend/routes/rekha.routes.js`, the chat and notification models, the visit and notification services, and `backend/sockets/index.js`.
- Regression test, `backend/tests/integration/rekhaChat.integration.test.js`.

## Verification

| Check | Result |
| --- | --- |
| Rekha booking and chat integration against isolated MongoDB replica set | 45 passed. The chat test uses separate synthetic Booker, worker, outsider, and reassigned-worker accounts and real HTTP and Socket.io. It covers activation, two-way events, retry deduplication, unread updates, reconnect catch-up, pagination, private image/PDF/receipt downloads, all three QR decisions, concurrent approval, reassignment, access denial, and read-only completion and cancellation. |
| Existing Rekha blueprint, visit, authorization, and worker-loop suites | 22 passed. |
| Expo Android Hermes bundle export | Passed. |
| Expo Web export | Passed. |
| Companion Vite web production build | Passed with the existing chunk-size warning. |
| Expo TypeScript check | Passed on the current workspace. The later Zoom integration resolved the doctor schedule status type mismatch. |
| Two local Chrome sessions using real Expo Web and worker web builds | Passed. Verified tracking auto-open, two-way live messaging, QR upload and preview, approval reaching the worker, authorized PDF sharing from Booker to worker, and worker history after reload. A follow-up Chrome check confirmed a loaded QR card on the older history page updates after Booker approval, without a manual refresh. |
| Native Android camera, file chooser, and resumed session | A handset or emulator was unavailable. The Hermes export passed. |

No real payments or patient documents were used. The test QR, receipt, and PDF were synthetic.

## Manual verification

1. Point Expo and the worker web app at the same development server. Use the existing MongoDB replica-set and private Vault storage configuration. Ensure the booking and assignment indexes are installed. Deploy the updated backend and companion clients together since the chat response includes metadata and cursor pagination.
2. Use a development Booker and approved worker. On a test booking, finish the test checkout, assign the worker, verify the meeting code, and start the visit from the worker dashboard. Keep tracking open in one run and leave it in another. Verify auto-open in the first run and the chat-ready notification in the second.
3. Send messages in both directions. Confirm unread counts clear after viewing, refresh the worker tab, and reopen the app. Disconnect a participant briefly and verify their conversation catches up. Send a JPEG or PNG and a synthetic PDF, and verify the other participant can open or save the file.
4. Send separate synthetic hospital QR requests and exercise approval, rejection, and suspicious reporting. Confirm both participants see the outcome, and that repeated approval is rejected. Check that the approved card describes settlement as unverified.
5. Reassign the worker and confirm the former worker loses chat and file access. Complete the visit and verify the Booker and current worker can review history without sending. Confirm a separate account cannot open the conversation by changing the ID.

## Remaining platform and rollout limits

- Rekha uses account notifications. The existing Expo push device registration is scoped to volunteers and does not register Rekha Booker or worker devices. Notifications appear inside the app. There are no server typing, delivered, or sender-facing read receipts.
- The masked-call endpoint returns sandbox bridge details. The new Booker chat does not offer that call until a working provider is connected. Android PDF viewing is through the saved file; inline PDF preview is available on the web.
- Inspect deployed chat and notification indexes if MongoDB automatic indexing is disabled. The history index is `{ booking: 1, createdAt: -1, _id: -1 }`; the unread index is `{ recipient: 1, type: 1, relatedId: 1, isRead: 1 }`.
