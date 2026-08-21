import { Stack } from 'expo-router';

// Basic details (name, email, phone, password, DOB, gender, primary location)
// are collected once on the shared Create Account screen for every role,
// including volunteers — so this wizard picks up from Skills & Availability.
export default function VolunteerLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="skills-availability" />
            <Stack.Screen name="identity-verification" />
            <Stack.Screen name="review" />
        </Stack>
    );
}