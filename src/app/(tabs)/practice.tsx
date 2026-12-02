import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { glossary, questions } from '@/content';
import { useProgress } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { usePurchases } from '@/purchases';
import { canPracticeTopic, canUse } from '@/purchases/access';
import { ALL_TOPICS, codeForTopic, PRACTICE_SIZES } from '@/quiz/build-session';
import { getOverallStats, getTopicStats, percent } from '@/storage/stats';

export default function PracticeScreen() {
  const router = useRouter();
  const { isPro } = usePurchases();
  const { attempts } = useProgress();
  const [size, setSize] = useState<number>(PRACTICE_SIZES[0]);
  const topics = getTopicStats(attempts);
  const overall = getOverallStats(attempts);

  const start = (topic: string, allowed: boolean) =>
    allowed
      ? router.push({ pathname: '/session', params: { mode: 'practice', topic, size } })
      : router.push('/paywall');

  return (
    <Screen title="Practice" subtitle="Instant feedback and an explanation after every question.">
      <SizePicker value={size} onChange={setSize} />
      <ListRow
        title="Mixed practice"
        detail={`All topics · ${progressText(overall.seen, questions.length, overall.correctLatest)}`}
        locked={!canUse('mixedPractice', isPro)}
        hint="Starts a practice round"
        onPress={() => start(ALL_TOPICS, canUse('mixedPractice', isPro))}
      />
      {topics.map((t) => {
        const code = codeForTopic(t.topic);
        const allowed = canPracticeTopic(code, isPro);
        return (
          <ListRow
            key={t.topic}
            title={t.topic}
            detail={`${!isPro && allowed ? 'Free · ' : ''}${progressText(t.seen, t.total, t.correctLatest)}`}
            locked={!allowed}
            disabled={t.total === 0}
            hint="Starts a practice round"
            onPress={() => start(code, allowed)}
          />
        );
      })}
      <ListRow
        title="Key terms"
        detail={`${glossary.length} definitions · searchable`}
        hint="Opens the glossary"
        onPress={() => router.push('/glossary')}
      />
    </Screen>
  );
}

function progressText(seen: number, total: number, correct: number) {
  if (total === 0) return 'No questions yet';
  if (seen === 0) return `${total} questions · not started`;
  return `${seen} of ${total} seen · ${percent(correct, seen)}% correct`;
}

function SizePicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.sizeRow}>
      <ThemedText type="small" themeColor="textSecondary">
        Questions per round
      </ThemedText>
      <View style={styles.segments} accessibilityRole="radiogroup">
        {PRACTICE_SIZES.map((n) => {
          const selected = n === value;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityLabel={`${n} questions`}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(n)}
              style={styles.segmentWrap}>
              <ThemedView
                type={selected ? 'backgroundSelected' : 'backgroundElement'}
                style={[styles.segment, selected && { borderColor: theme.tint }]}>
                <ThemedText type={selected ? 'smallBold' : 'small'}>{n}</ThemedText>
              </ThemedView>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  segments: { flexDirection: 'row', gap: Spacing.one },
  segmentWrap: { minWidth: 48 },
  segment: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
