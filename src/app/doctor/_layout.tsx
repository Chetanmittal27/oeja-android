import { Stack } from 'expo-router';
import { DoctorRegistrationProvider } from '@/context/DoctorRegistrationContext';

export default function DoctorLayout() {
  return (
    <DoctorRegistrationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="basic-info" />
        <Stack.Screen name="professional-details" />
        <Stack.Screen name="clinic-information" />
        <Stack.Screen name="upload-documents" />
      </Stack>
    </DoctorRegistrationProvider>
  );
}