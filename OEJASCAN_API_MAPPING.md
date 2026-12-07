# OejaScan API mapping

## Source and workflow

The separate web repository implements intake in `frontend/src/pages/OejaScan/ScanIntakePage.jsx:292–365`, follow-up in `ScanCaseHubPage.jsx`, report viewing in `ScanReportPage.jsx` and consent history in `ScanConsentSettingsPage.jsx`. The web client creates the case, records a synthetic payment reference, uploads files, and submits consent. Android uses the existing server case, upload, consent and report contracts. The placeholder reference and ledger flags provide no evidence of a financial transaction.

The mobile implementation follows patient selection → clinical details → configured imaging modality and tier → file selection → versioned consent and quote review → case creation → multipart upload or centre-link handoff → consent-driven ingestion → case tracking → released report and Vault.

## Patient endpoints

Paths are relative to `/api`. Unless noted, use the existing authenticated bearer. The app uses patient accounts. Family permissions are independently checked by the server.

| Contract | Request and response | Backend source |
| --- | --- | --- |
| GET /scan/bootstrap | `{success,config,policies,steps,comparisonMeta,bookableFamily,residency}`. `bookableFamily[]` contains `accessId,patientProfileId,ownerUserId,fullName,gender,canTrack` for links with `canBook`. | `routes/scan.routes.js:40`, `controllers/scan.controller.js:76` |
| POST /scan/cases | `reason,intakeAnswers:{q1Symptoms,q2History,q3Question},expectedModality,turnaroundTier,uploadChannel,filmPhotoWarningAccepted,language`. Linked family passes `familyAccessId`. Dependent passes `actingFor:{isActingForOther,relationship,patientName,patientAge,patientGender,isMinor}`. Optional `abhaAddress,abhaNumber` and consent booleans are supported. Returns `{success,case,redFlagAlert,paymentHoldOrder}`. Backend red-flag precheck can change the effective tier and quote. | `scan.controller.js:120` |
| POST /scan/cases/:id/upload | Multipart `files` and `itemRole` of `scan_dicom,film_photo,centre_report,patient_document`. Also accepts `uploadChannel,filmPhotoWarningAccepted`. Returns `{success,message,case,items,pipelineResult}`. Requires ownership or `canBook`. | `scan.routes.js:31,46`, `scan.controller.js:389` |
| POST /scan/cases/:id/centre-link | `{url,centreName?}` → `{success,message,case,opsTask}`. Both archive and viewer links create an operations retrieval task. Requires `canBook` for family. | `scan.controller.js:529` |
| POST /scan/cases/:id/consents | `{language,isMinorOrManaged,consents:{second_opinion,research,abha_link,paid_vault}}` → `{success,message,case,consents,pipelineResult}`. Clinical consent requires explicit true and triggers ingestion once images have arrived. | `scan.controller.js:596`, `services/scanConsent.service.js:28` |
| POST /scan/cases/:id/identity-confirm | `{action:"confirm"|"cancel",note?}` → `{success,message,case,pipelineResult?}`. Only valid from `mismatch_paused`; requires ownership or `canBook`. | `scan.controller.js:649` |
| POST /scan/cases/:id/upload-complete | Existing ingestion trigger. Android uses the checked consent endpoint after initial uploads and the checked upload endpoint for additional images, keeping the separate upload-complete handler outside the mobile path. | `scan.controller.js:717` |
| GET /scan/cases | `{success,cases}` sorted newest first, without pagination. Includes self and links with `canTrack`. | `scan.controller.js:751` |
| GET /scan/cases/:id | `{success,case,items,consents,opsTasks}`. Android selects patient-visible case fields and omits storage paths and staff notes. | `scan.controller.js:778` |
| GET /scan/cases/:id/report | `{success,case,report,patientIdentity,comparisonMeta,careContext,nextSteps}`. Signed and delivered states only. A major discrepancy under lead review is excluded. | `scan.controller.js:810` |
| GET /scan/cases/:id/report/download | Authorized signed PDF download. Android uses the existing private download helper. | `scan.controller.js:900` |
| GET /scan/consents/my | `{success,consents,withdrawals,policies}` for the signed-in patient. | `scan.controller.js:954` |
| POST /scan/consents/research/withdraw | `{caseId?,reason?}`. Records withdrawal and removes the eligible research copy from future use. | `scan.controller.js:977`, `scanConsent.service.js` |
| POST /scan/cases/:id/abha/revoke | Optional `{reason}`. Revokes the owner’s linked CareContext. | `scan.controller.js:998` |
| POST /scan/cases/:id/abha/doctor-approval | `{doctorName,doctorHprId,decision}` → `{success,careContext}`. Appends an approval record. There is no verified pending-request identity in this request, so Android does not manufacture approval identities. | `scan.controller.js:1020` |
| POST /scan/complaints | `{caseId?,category,subject,description}` → `{success,complaint}` with `ticketNo,status`. | `scan.controller.js:1059` |
| GET /scan/complaints | `{success,complaints}` scoped to the caller, sorted newest first. | `scan.controller.js:1102` |

Backend source paths are under `Oeja-Web-Application/backend` unless noted. Additional compatibility paths are documented in `routes/scan.routes.js:66–69`. They use the legacy quote, payment and unroutable-case Vault procedures.

## Config, clinical gates and reports

- `config.acceptedModalities` is the source of truth for CR/DX (X-ray), CT, and MR. `pricingInr` contains modality base fees, urgent surcharge and annual Vault fee. `normalSlaMinutes` and `urgentSlaMinutes` define turnarounds. The case quote is authoritative. `services/scanConfig.service.js`.
- Document storage uses private Clinical storage, not a public media CDN. Multipart limits are 30 files per request and 1 GiB per file (raised from 100 MiB in `routes/scan.routes.js`; uploads are buffered in memory). Android sends one file per request with progress where available. DICOM/ZIP, acknowledged X-ray film JPEG/PNG and diagnostic documents use separate roles. Processing and identity checks remain on the backend. `services/ingest.service.js:34`.
- Policies have `consentType,version,required,titleEn,titleHi,shortEn,shortHi,fullTextEn,fullTextHi`. The server records language, policy version, hash and actor. Optional choices default off.
- Typical progression is `started → uploaded → consented → checked → queued → reading → signed → delivered`. The server may use `ops_download_pending`, `mismatch_paused`, `needs_more`, `clinical_lead_review`, `rejected` or `refunded`. Legacy states are defined in `constants/oejaScan.js:3`. The app should display actual status and timestamps.
- The radiology controller owns claim, independent draft, OTP sign-off and original-report comparison. A major difference requires clinical-lead review. The patient app calls no staff actions.
- Report delivery saves a Vault record and records its identifier on `case.vaultRecordId`. Android opens the existing authorized Vault record route. `services/delivery.service.js:107–184`.
- In the inspected ABHA integration, initial verification checks format and M2 builds an internal CareContext. Those operations do not establish a live ABDM link. `services/scanAbha.service.js:11,46`.
- No dedicated authenticated patient case event exists in the inspected Socket.io routes. Use focused polling and refetch on foreground. The existing signed-report notification is separate from case tracking.
