import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { LockedCard } from '@/components/locked-card';
import { Card, Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { getQuestion } from '@/content';
import { useNow } from '@/hooks/use-now';
import { useProgress } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { canUse } from '@/purchases/access';
import { usePurchases } from '@/purchases';
import { missedIds, REVIEW_SIZE, type SessionMode } from '@/quiz/build-session';
import { BOX_INTERVAL_DAYS, dueItems, MAX_BOX } from '@/quiz/leitner';
import { setFlag } from '@/storage/progress';

export default function ReviewScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { isPro } = usePurchases();
  const { attempts, review, flags, reload } = useProgress();
  const now = useNow();

  const due = now ? dueItems(review, now) : [];
  const missed = missedIds(attempts);
  const start = (mode: SessionMode) => router.push({ pathname: '/session', params: { mode } });

  if (!canUse('review', isPro)) {
    return (
      <Screen title="Review">
        <LockedCard
          title="The review queue is part of full access"
          body="Questions you miss come back after 1, 3, 7, 14 and 30 days until you know them. Flag any question to revisit it here."
        />
      </Screen>
    );
  }

  return (
    <Screen
      title="Review"
      subtitle="Missed questions come back sooner; ones you know come back less often.">
      <ListRow
        title="Due today"
        detail={
          due.length
            ? `${due.length} question${due.length === 1 ? '' : 's'}${due.length > REVIEW_SIZE ? ` · ${REVIEW_SIZE} per round` : ''}`
            : 'Nothing due. Practice to find more to review.'
        }
        disabled={due.length === 0}
        hint="Starts a review round"
        onPress={() => start('due')}
        testID="review-due"
      />
      <ListRow
        title="Missed questions"
        detail={missed.length ? `${missed.length} where your last answer was wrong` : 'None yet'}
        disabled={missed.length === 0}
        hint="Starts a round of missed questions"
        onPress={() => start('missed')}
      />
      <ListRow
        title="Flagged questions"
        detail={flags.length ? `${flags.length} flagged` : 'Flag a question while practising'}
        disabled={flags.length === 0}
        hint="Starts a round of flagged questions"
        onPress={() => start('flagged')}
      />

      <Card>
        <ThemedText type="smallBold">Review boxes</ThemedText>
        <View style={styles.boxes}>
          {Array.from({ length: MAX_BOX }, (_, i) => i + 1).map((box) => (
            <View
              key={box}
              style={styles.box}
              accessible
              accessibilityLabel={`Box ${box}: ${review.filter((r) => r.box === box).length} questions`}>
              <ThemedText type="smallBold">{review.filter((r) => r.box === box).length}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {BOX_INTERVAL_DAYS[box - 1]}d
              </ThemedText>
            </View>
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Each box shows how many questions wait that many days before coming back. Get one right in
          the last box and it leaves the queue.
        </ThemedText>
      </Card>

      {flags.length > 0 ? (
        <Card>
          <ThemedText type="smallBold">Flagged</ThemedText>
          {flags.map((f) => {
            const q = getQuestion(f.questionId);
            if (!q) return null;
            return (
              <View key={f.questionId} style={styles.flagRow}>
                <ThemedText type="small" numberOfLines={2} style={styles.flex}>
                  {q.q}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove flag"
                  hitSlop={8}
                  style={styles.unflag}
                  onPress={async () => {
                    await setFlag(f.questionId, false);
                    reload();
                  }}>
                  <ThemedText type="small" style={{ color: theme.tint }}>
                    Remove
                  </ThemedText>
                </Pressable>
              </View>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  boxes: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.two },
  box: { alignItems: 'center', minWidth: 44 },
  flagRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  unflag: { minHeight: 44, justifyContent: 'center' },
});
