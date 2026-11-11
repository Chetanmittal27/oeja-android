# Oeja SwasthSetu - notes for AI coding tools

- Expo **SDK 54**, React Native, TypeScript. Read the matching docs: https://docs.expo.dev/versions/v54.0.0/
- Navigation is **React Navigation** (not Expo Router). Routes are declared in `src/app/navigation/`.
- Signed-out screens (Welcome, Login, registration) are in `AuthNavigator`; signed-in screens are in `AppNavigator`.
- Registration code lives in `src/features/registration/`. Add a screen by following `docs/MERGE_NOTES.md` section 10.
- Colours come from `src/theme/colors.ts` and `src/theme/ui.ts`. Do not hard-code hex values in screens.
- Never commit secrets or any file named `.env*` (the repository security scan fails the PR).
- Git flow: branch from `dev` as `feature/<name>`, open the PR into `dev`. See `docs/DEVELOPMENT_WORKFLOW.md`.
