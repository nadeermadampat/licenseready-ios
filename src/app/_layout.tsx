import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { flushReports } from '@/services/report';
import { initMonitoring, withMonitoring } from '@/services/monitoring';
import { loadAppSettings, useAppSettings } from '@/state/app-settings';

initMonitoring();
SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const colorScheme = useColorScheme();
  const settings = useAppSettings();

  useEffect(() => {
    loadAppSettings().then(() => {
      SplashScreen.hideAsync();
      flushReports().catch(() => {}); // send reports queued while offline
    });
  }, []);

  if (!settings.loaded) return null; // splash stays up until settings are read

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!settings.onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={settings.onboarded}>
          <Stack.Screen name="(tabs)" />
          {/* Study runs cover the tabs so the user can focus. */}
          <Stack.Screen
            name="session"
            options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
          />
          <Stack.Screen
            name="exam-session"
            options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
          />
          <Stack.Screen
            name="glossary"
            options={{ headerShown: true, title: 'Key terms', headerBackTitle: 'Back' }}
          />
          {/* Sheets, reachable from anywhere in the app including during a session. */}
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="report" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default withMonitoring(RootLayout);
