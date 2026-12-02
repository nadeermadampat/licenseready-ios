import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fromDateKey, toDateKey } from '@/state/app-settings';

type DateStepperProps = {
  /** `YYYY-MM-DD` or null for "not scheduled". */
  value: string | null;
  onChange: (value: string | null) => void;
};

const STEPS = [
  { label: '−1 wk', days: -7 },
  { label: '−1 day', days: -1 },
  { label: '+1 day', days: 1 },
  { label: '+1 wk', days: 7 },
];

/**
 * Exam-date picker that works the same on iPhone, Expo Go and the browser preview
 * (no native date-picker module). Dates before today are not allowed.
 */
export function DateStepper({ value, onChange }: DateStepperProps) {
  const theme = useTheme();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!value) {
    return (
      <View style={styles.row}>
        {[14, 30, 60].map((days) => (
          <Chip
            key={days}
            label={days === 14 ? 'In 2 weeks' : days === 30 ? 'In 1 month' : 'In 2 months'}
            onPress={() => {
              const d = new Date(today);
              d.setDate(d.getDate() + days);
              onChange(toDateKey(d));
            }}
          />
        ))}
      </View>
    );
  }

  const date = fromDateKey(value);
  const step = (days: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    onChange(toDateKey(d < today ? today : d));
  };

  return (
    <View style={styles.wrap}>
      <ThemedText
        type="smallBold"
        style={[styles.date, { color: theme.text }]}
        accessibilityLiveRegion="polite">
        {date.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })}
      </ThemedText>
      <View style={styles.row}>
        {STEPS.map((s) => (
          <Chip
            key={s.label}
            label={s.label}
            accessibilityLabel={`${s.days > 0 ? 'Later' : 'Earlier'} by ${Math.abs(s.days) === 7 ? 'one week' : 'one day'}`}
            onPress={() => step(s.days)}
          />
        ))}
      </View>
      <Chip label="Not scheduled yet" onPress={() => onChange(null)} />
    </View>
  );
}

function Chip({
  label,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.chipWrap, pressed && styles.pressed]}>
      <ThemedView type="backgroundSelected" style={styles.chip}>
        <ThemedText type="small">{label}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  date: { fontSize: 17 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chipWrap: { flexGrow: 1 },
  chip: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
