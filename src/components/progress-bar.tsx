import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ProgressBarProps = {
  /** 0–100. */
  value: number;
  color?: string;
  height?: number;
};

export function ProgressBar({ value, color, height = 8 }: ProgressBarProps) {
  const theme = useTheme();
  const width = `${Math.max(0, Math.min(100, value))}%` as const;
  return (
    <View
      style={[
        styles.track,
        { height, borderRadius: height / 2 },
        { backgroundColor: theme.backgroundSelected },
      ]}>
      <View
        style={{ width, height, borderRadius: height / 2, backgroundColor: color ?? theme.tint }}
      />
    </View>
  );
}

type TopicBarProps = {
  label: string;
  /** Right-hand text, e.g. "7/10". */
  detail: string;
  /** 0–100. */
  value: number;
  /** Bar turns green at or above this. */
  goal: number;
};

/** A labelled score bar; colour is backed by the text detail, never colour alone. */
export function TopicBar({ label, detail, value, goal }: TopicBarProps) {
  const theme = useTheme();
  return (
    <View style={styles.topicRow} accessible accessibilityLabel={`${label}: ${detail}`}>
      <View style={styles.topicLabel}>
        <ThemedText type="small" style={styles.flex}>
          {label}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {detail}
        </ThemedText>
      </View>
      <ProgressBar value={value} color={value >= goal ? theme.success : theme.danger} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  flex: { flex: 1 },
  topicRow: { gap: Spacing.one },
  topicLabel: { flexDirection: 'row', gap: Spacing.two },
});
