import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { pack, questions } from '@/content';

/**
 * Shown while the bank is in early access (any question not yet approved by the licensed
 * reviewer). Disappears automatically once a build ships only reviewed questions.
 */
export function EarlyAccessNotice() {
  if (!pack.earlyAccess) return null;

  return (
    <ThemedView
      type="backgroundElement"
      style={styles.notice}
      accessibilityRole="summary"
      testID="early-access-notice">
      <ThemedText type="smallBold">Early access</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        All questions are original and written to the official Texas exam outline. They have not yet
        been checked by a licensed Texas agent ({pack.reviewedCount} of {questions.length} reviewed
        so far). If something looks wrong, please report it.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderLeftWidth: 4,
    borderLeftColor: '#E8A33D',
  },
});
