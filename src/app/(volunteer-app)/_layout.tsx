import { Stack } from 'expo-router';

// Post-login volunteer experience. Currently a single operations screen —
// add more Stack.Screen entries here (e.g. history, profile) as they're built,
// following the same pattern as (patient-app)/(doctor-app).
export default function VolunteerAppLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="dashboard" />
        </Stack>
    );
}