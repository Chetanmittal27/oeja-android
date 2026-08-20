import { Stack } from 'expo-router';

export default function HospitalLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="organization" />
            <Stack.Screen name="facilities" />
            <Stack.Screen name="upload-documents" />
            <Stack.Screen name="review" />
        </Stack>
    );
}
