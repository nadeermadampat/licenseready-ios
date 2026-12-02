import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ModalHeaderProps = {
  title: string;
  /** Left button label, e.g. "Close" or "End". */
  closeLabel?: string;
  onClose: () => void;
  /** Right-hand text (e.g. a counter or timer). */
  right?: React.ReactNode;
};

/** Top bar for full-screen and sheet screens that hide the stack header. */
export function ModalHeader({ title, closeLabel = 'Close', onClose, right }: ModalHeaderProps) {
  const theme = useTheme();
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onClose}
        hitSlop={8}
        style={styles.side}>
        <ThemedText type="smallBold" style={{ color: theme.tint }}>
          {closeLabel}
        </ThemedText>
      </Pressable>
      <ThemedText
        type="smallBold"
        numberOfLines={1}
        style={styles.title}
        accessibilityRole="header">
        {title}
      </ThemedText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  side: { minWidth: 72, minHeight: 44, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
});
