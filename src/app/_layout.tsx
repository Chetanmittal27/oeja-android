import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { VolunteerRegistrationProvider } from '@/context/VolunteerRegistrationContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const colorScheme = useColorScheme();

    useEffect(() => {
        SplashScreen.hideAsync();
    }, []);

    return (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <VolunteerRegistrationProvider>
                <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="onboarding" />
                    <Stack.Screen name="signin" />
                    <Stack.Screen name="create-account" />
                    <Stack.Screen name="partner" />
                    <Stack.Screen name="doctor" />
                    <Stack.Screen name="volunteer" />
                </Stack>
            </VolunteerRegistrationProvider>
        </ThemeProvider>
    );
}