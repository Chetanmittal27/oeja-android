# Oeja SwasthSetu patient UI review

Open [OEJA_UI_REVIEW.html](./OEJA_UI_REVIEW.html) in a browser. It opens on the patient dashboard, with the module list to the left, an interactive phone in the center and the selected screen’s notes on the right. On mobile, use **Screens** to open the module list and **Notes** to see the current state and its workflow links.

- Click an app control with a linked capture to follow that workflow. Turn on **Tap targets** to see every available link on the current screen. The notes also list available workflow links.
- Use **Back** to retrace your own path, or the arrow controls and arrow keys to step through the review order. Each state has a shareable URL fragment.
- Scroll or swipe inside the phone to move through a longer screen. Numbered scroll positions provide direct access to each capture.
- Use **Enlarge** to inspect all captures for the selected state, including its scroll positions. The enlarged view supports full screen. The print layout includes every captured screen and scroll position.

The review includes the images, styling and controls in one HTML file. It works offline without Expo or an API connection. Taps switch between screenshots of the existing app and do not submit forms, charge money or contact providers.

## Coverage

The review contains **77 screen states** and **115 screenshots** across six modules. A screen state can have multiple screenshots when content extends below the viewport.

| Module | Screen states | Included workflows |
| --- | ---: | --- |
| Patient registration and login | 7 | Welcome and language, sign-in, registration, gender selector, success modal and password recovery |
| Patient dashboard | 7 | Home, notifications and appointment deep link, profile, Vault, medical records and medicines |
| Oeja Rekha | 13 | Hospital search and details, visit scheduling, hourly and report-collection forms, booking list, payment review, visit tracking, messages and rating |
| OejaScan | 27 | Patient and dependent selection, clinical intake, modality and tier, file and centre-link intake, consent, quote, demo payment, case tracking and exceptions, released report and Vault, consent settings and complaints |
| AskDoc | 12 | Guest and signed-in entry, details, guest verification, doctor selection, demo checkout and receipt, plus in-app provider payment and consultation statuses |
| Book appointment | 11 | Appointment list, specialty search, doctor and clinic address, date and slot selection, review, clinic and online payment options, confirmation and saved appointment receipt |

## Capture methodology

- Inspected the React Navigation route registry, original screens and API response readers to identify the patient paths and interactive states.
- Captured the existing Expo Web app using Playwright and Chrome at **390 × 844 CSS pixels** and a device scale factor of **2**. The embedded PNGs retain their original **780 × 1688** dimensions.
- Used normal app navigation and form interactions where available. Protected routes that needed a specific record were opened through the app’s existing React Navigation reference in the same fixture session. The capture did not change production components, routes or styling.
- Intercepted API requests at the browser boundary and supplied synthetic data. Outbound requests to outside services were blocked. No real patient data, credentials, OTPs, payments or bookings were used. A form may still display the app’s built-in example placeholder for a code.
- Captured the top and subsequent vertical scroll positions with overlap, preserving the app’s fixed headers, footers and actual viewport proportions.

## Limitations

- This is the Expo Web rendering of the React Native application. Android system surfaces, including the native keyboard, system date picker, permission prompts and OS window chrome, are outside the capture.
- The OejaScan tracking screen after submission was opened directly through the app navigator. The ordinary submit action recorded the fixture response but did not automatically open that route during the capture.
- Razorpay and Zoom pages, a live video call, external ABHA exchange and protected medical files are outside the artifact. Checkout, signed-report and receipt controls show their in-app states. Clinical and financial outcomes in the screenshots are fixtures.

## Browser verification

Playwright opened the local HTML with browser networking disabled. All 115 PNGs decoded at 780 × 1688 and matched the original captures byte for byte. The test checked all 77 screen links and 109 tap targets, desktop layout, mobile screen picker and notes, workflow Back, keyboard navigation, wheel scrolling, enlargement, full-screen viewing and print. The offline review made zero network requests and produced zero JavaScript errors.
