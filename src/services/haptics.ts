import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Answer feedback taps. iPhone only: the web build would ask the browser to vibrate, which
 * adds nothing in a desktop preview. Failures (Low Power Mode, older hardware) are ignored.
 */
const enabled = Platform.OS === 'ios';

export function answerHaptic(correct: boolean): void {
  if (!enabled) return;
  Haptics.notificationAsync(
    correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
  ).catch(() => {});
}

export function selectionHaptic(): void {
  if (!enabled) return;
  Haptics.selectionAsync().catch(() => {});
}
