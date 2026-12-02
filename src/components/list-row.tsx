import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ListRowProps = {
  title: string;
  detail?: string;
  /** Shows a lock and says "Locked" to VoiceOver; the press still fires (opens the paywall). */
  locked?: boolean;
  disabled?: boolean;
  /** VoiceOver hint, e.g. "Starts a practice round". */
  hint?: string;
  onPress: () => void;
  testID?: string;
};

/** Tappable card row with a chevron (44pt+ target). */
export function ListRow({ title, detail, locked, disabled, hint, onPress, testID }: ListRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}${locked ? ', locked' : ''}${detail ? `. ${detail}` : ''}`}
      accessibilityHint={locked ? 'Shows the full-access unlock' : hint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => (pressed || disabled ? styles.dimmed : null)}>
      <ThemedView type="backgroundElement" style={styles.row}>
        <View style={styles.text}>
          <ThemedText type="smallBold">{title}</ThemedText>
          {detail ? (
            <ThemedText type="small" themeColor="textSecondary">
              {detail}
            </ThemedText>
          ) : null}
        </View>
        {locked ? (
          <ThemedText style={styles.icon} accessibilityElementsHidden>
            🔒
          </ThemedText>
        ) : null}
        <ThemedText style={[styles.chevron, { color: theme.textSecondary }]}>›</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.half },
  icon: { fontSize: 16 },
  chevron: { fontSize: 24 },
  dimmed: { opacity: 0.6 },
});
