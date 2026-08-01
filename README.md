# SwasthSetu — Mobile App

Mobile application for the SwasthSetu platform, built with React Native (Expo) to deliver secure, scalable, and user-friendly healthcare services on Android and iOS.

SwasthSetu connects patients, doctors, and healthcare partners (hospitals, clinics, labs, pharmacies, ambulance services) on a single network — enabling instant doctor booking, AI-guided health assistance, digital medical records, and emergency response, all in one app.

This app uses the same MERN backend as the SwasthSetu web application.

---

## Tech stack

- **Framework:** React Native (Expo, TypeScript)
- **Navigation:** Expo Router
- **State management:** Zustand
- **API layer:** Axios
- **Real-time:** Socket.IO client
- **Auth:** JWT + biometric authentication
- **Forms:** React Hook Form + Zod
- **Backend:** Existing SwasthSetu MERN API (shared with web app)

---

## Getting started

```bash
git clone <repo-url>
cd SwasthSetu
npm install
npx expo start
```

Press `a` for Android emulator, `i` for iOS simulator.

Create a `.env` file with your backend URL:

```
EXPO_PUBLIC_API_BASE_URL=http://<your-backend-host>:<port>/api
```

---

## File structure

```
SwasthSetu/
└── src/
    ├── app/                        # Expo Router screens (routes = file paths)
    │   ├── _layout.tsx
    │   ├── index.tsx
    │   ├── onboarding.tsx
    │   ├── signin.tsx
    │   ├── create-account.tsx
    │   ├── forgot-password.tsx
    │   ├── under-review.tsx
    │   ├── application-rejected.tsx
    │   │
    │   ├── doctor/                 # doctor registration flow
    │   │   ├── _layout.tsx
    │   │   ├── basic-info.tsx
    │   │   ├── professional-details.tsx
    │   │   ├── clinic-information.tsx
    │   │   └── upload-documents.tsx
    │   │
    │   ├── partner/                # partner registration flow
    │   │   ├── _layout.tsx
    │   │   ├── partner-type.tsx
    │   │   ├── pharmacy/
    │   │   ├── lab/
    │   │   └── ambulance/
    │   │
    │   ├── volunteer/              # volunteer registration flow
    │   │
    │   ├── (patient-app)/          # post-login patient experience
    │   │   ├── _layout.tsx         # tab navigator
    │   │   ├── home.tsx
    │   │   ├── askdoc/
    │   │   ├── appointments/
    │   │   ├── medical-records/
    │   │   ├── lab-reports/
    │   │   ├── prescriptions/
    │   │   ├── payments/
    │   │   └── profile.tsx
    │   │
    │   ├── (doctor-app)/           # post-login doctor experience
    │   │   ├── _layout.tsx
    │   │   ├── dashboard.tsx
    │   │   ├── schedule.tsx
    │   │   ├── appointments/
    │   │   ├── patients/
    │   │   └── profile.tsx
    │   │
    │   ├── (partner-app)/          # post-login partner experience
    │   ├── (volunteer-app)/        # post-login volunteer experience
    │   ├── (admin-app)/            # post-login admin experience
    │   │
    │   ├── emergency/
    │   │   └── request.tsx
    │   │
    │   └── chat/
    │       └── [sessionId].tsx     # dynamic route
    │
    ├── components/
    │   ├── ui/                     # generic UI (themed-text, themed-view, etc.)
    │   ├── common/                 # StepProgress, Dropdown, Button, Card, etc.
    │   ├── doctor/
    │   ├── patient/
    │   ├── emergency/
    │   └── chat/
    │
    ├── services/                   # one file per backend controller
    │   ├── api.ts                  # axios instance, base URL, interceptors
    │   ├── auth.service.ts
    │   ├── patient.service.ts
    │   ├── doctor.service.ts
    │   ├── partner.service.ts
    │   ├── volunteer.service.ts
    │   ├── appointment.service.ts
    │   ├── askdoc.service.ts
    │   ├── chat.service.ts
    │   ├── emergency.service.ts
    │   ├── labReport.service.ts
    │   ├── medicalRecord.service.ts
    │   ├── notification.service.ts
    │   ├── payment.service.ts
    │   ├── prescription.service.ts
    │   ├── review.service.ts
    │   ├── admin.service.ts
    │   ├── analytics.service.ts
    │   └── upload.service.ts
    │
    ├── store/                      # global state (Zustand)
    │   ├── index.ts
    │   └── slices/
    │       ├── authSlice.ts
    │       ├── userSlice.ts
    │       ├── appointmentSlice.ts
    │       ├── chatSlice.ts
    │       └── notificationSlice.ts
    │
    ├── context/                    # multi-step registration form state
    │   ├── DoctorRegistrationContext.tsx
    │   ├── PartnerRegistrationContext.tsx
    │   └── VolunteerRegistrationContext.tsx
    │
    ├── hooks/
    │   ├── useAuth.ts
    │   ├── useSocket.ts
    │   └── useBiometricAuth.ts
    │
    ├── sockets/                    # real-time event handlers
    │   ├── socket.ts
    │   ├── chat.socket.ts
    │   ├── appointment.socket.ts
    │   └── emergency.socket.ts
    │
    ├── utils/
    │   ├── apiResponse.ts
    │   ├── storage.ts
    │   ├── validation.ts
    │   ├── formatters.ts
    │   └── constants.ts
    │
    ├── constants/
    │   ├── colors.ts
    │   ├── typography.ts
    │   └── config.ts
    │
    └── assets/
        └── images/
```

---

## Status

🚧 In active development — onboarding, authentication, and registration flows (Patient, Doctor, Partner, Volunteer) are in progress.