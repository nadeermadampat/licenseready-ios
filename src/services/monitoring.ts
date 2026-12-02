import * as Sentry from '@sentry/react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Crash reporting with Sentry, OFF until a DSN is configured.
 *
 * It turns on only when all of these hold:
 *   - EXPO_PUBLIC_SENTRY_DSN is set (EAS environment variable; never committed)
 *   - it's a native iOS build (not Expo Go, not the browser preview)
 *   - it's not a development build (__DEV__ false)
 * No analytics, no session replay, no personal data: crashes and errors only
 * (keeps the App Privacy label to "Crash Data, not linked to you").
 */
const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const monitoringEnabled =
  !!DSN &&
  !__DEV__ &&
  Platform.OS === 'ios' &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export function initMonitoring(): void {
  if (!monitoringEnabled) return;
  Sentry.init({
    dsn: DSN,
    release: Constants.expoConfig?.version,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    enableAutoSessionTracking: false,
    attachScreenshot: false,
  });
}

/** Wraps the root component so render crashes are captured (a no-op wrapper when off). */
export function withMonitoring(component: React.ComponentType<Record<string, unknown>>) {
  return monitoringEnabled ? Sentry.wrap(component) : component;
}

export function reportError(error: unknown): void {
  if (monitoringEnabled) Sentry.captureException(error);
}
