import { Stack } from 'expo-router';

export default function AmbulanceLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="organization" />
      <Stack.Screen name="fleet-details" />
      <Stack.Screen name="upload-documents" />
      <Stack.Screen name="review" />
    </Stack>
  );
}