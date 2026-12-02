import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** `selected` is the mock exam's neutral pick (no right/wrong shown until submit). */
export type ChoiceState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dimmed';

type ChoiceButtonProps = {
  letter: string;
  text: string;
  state: ChoiceState;
  disabled: boolean;
  onPress: () => void;
};

const MARK: Record<ChoiceState, string> = {
  idle: '',
  selected: '●',
  correct: '✓',
  wrong: '✗',
  dimmed: '',
};
const SPOKEN: Record<ChoiceState, string> = {
  idle: '',
  selected: ', selected',
  correct: ', correct answer',
  wrong: ', your answer, incorrect',
  dimmed: '',
};

/** One answer option. Right/wrong use colour plus a mark and spoken label, never colour alone. */
export function ChoiceButton({ letter, text, state, disabled, onPress }: ChoiceButtonProps) {
  const theme = useTheme();
  const tone =
    state === 'correct'
      ? { border: theme.success, background: theme.successBackground, mark: theme.success }
      : state === 'selected'
        ? { border: theme.tint, background: theme.backgroundSelected, mark: theme.tint }
        : state === 'wrong'
          ? { border: theme.danger, background: theme.dangerBackground, mark: theme.danger }
          : {
              border: theme.backgroundSelected,
              background: theme.backgroundElement,
              mark: theme.text,
            };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${letter}. ${text}${SPOKEN[state]}`}
      accessibilityState={{ disabled, selected: state !== 'idle' && state !== 'dimmed' }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { borderColor: tone.border, backgroundColor: tone.background },
        state === 'dimmed' && styles.dimmed,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.letter, { borderColor: tone.border }]}>
        <ThemedText type="smallBold">{letter}</ThemedText>
      </View>
      <ThemedText style={styles.text}>{text}</ThemedText>
      <ThemedText type="smallBold" style={[styles.mark, { color: tone.mark }]}>
        {MARK[state]}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 2,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  mark: { width: 20, fontSize: 18, textAlign: 'center' },
  dimmed: { opacity: 0.55 },
  pressed: { opacity: 0.75 },
});
