import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import type { Question } from '@/content';
import { useTheme } from '@/hooks/use-theme';

export const LETTERS = ['A', 'B', 'C', 'D'];

/** Flag for review + report, shown under every question. */
export function QuestionTools({
  flagged,
  onFlag,
  onReport,
}: {
  flagged: boolean;
  onFlag: () => void;
  onReport: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.tools}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={flagged ? 'Remove flag' : 'Flag for review'}
        accessibilityState={{ selected: flagged }}
        onPress={onFlag}
        style={({ pressed }) => [styles.tool, pressed && styles.pressed]}>
        <ThemedText type="small" style={{ color: theme.tint }}>
          {flagged ? '⚑ Flagged' : '⚐ Flag for review'}
        </ThemedText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Report a problem with this question"
        onPress={onReport}
        style={({ pressed }) => [styles.tool, pressed && styles.pressed]}>
        <ThemedText type="small" style={{ color: theme.tint }}>
          Report a problem
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** A missed question with the user's choice, the answer and the explanation. */
export function MissedCard({ question, picked }: { question: Question; picked: number | null }) {
  const theme = useTheme();
  return (
    <ThemedView type="backgroundElement" style={styles.missedCard}>
      <ThemedText type="small">{question.q}</ThemedText>
      <ThemedText type="small" style={{ color: theme.danger }}>
        {picked === null
          ? '✗ Left blank'
          : `✗ You chose ${LETTERS[picked]}. ${question.choices[picked]}`}
      </ThemedText>
      <ThemedText type="small" style={{ color: theme.success }}>
        ✓ Answer {LETTERS[question.answer]}. {question.choices[question.answer]}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {question.explain}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  tool: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.one },
  pressed: { opacity: 0.6 },
  missedCard: { gap: Spacing.one, padding: Spacing.three, borderRadius: Spacing.three },
});
