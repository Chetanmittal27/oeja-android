import { Stack } from 'expo-router';
import { PartnerRegistrationProvider } from '@/context/PartnerRegistrationContext';

export default function PartnerLayout() {
  return (
    <PartnerRegistrationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="partner-type" />
        <Stack.Screen name="hospital" />
        <Stack.Screen name="pharmacy" />
        <Stack.Screen name="lab" />
        <Stack.Screen name="ambulance" />
      </Stack>
    </PartnerRegistrationProvider>
  );
}