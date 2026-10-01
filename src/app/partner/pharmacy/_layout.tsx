import { Stack } from 'expo-router';

export default function PharmacyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="organization" />
      <Stack.Screen name="services" />
      <Stack.Screen name="upload-documents" />
      <Stack.Screen name="review" />
    </Stack>
  );
}