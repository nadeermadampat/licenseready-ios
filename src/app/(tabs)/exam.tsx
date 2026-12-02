import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { LockedCard } from '@/components/locked-card';
import { Card, Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { pack } from '@/content';
import { useNow } from '@/hooks/use-now';
import { EXAM_DRAFT_KEY, useProgress } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { canUse } from '@/purchases/access';
import { usePurchases } from '@/purchases';
import { examSize, formatClock, secondsLeft } from '@/quiz/mock-exam';
import { setValue } from '@/storage/progress';
import { percent } from '@/storage/stats';

export default function ExamScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { isPro } = usePurchases();
  const { exams, examDraft, reload } = useProgress();
  const now = useNow();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const full = examSize('full', pack.mockExam);
  const half = examSize('half', pack.mockExam);

  const start = (length: 'full' | 'half') =>
    router.push({ pathname: '/exam-session', params: { length } });
  const left = examDraft && now ? secondsLeft(examDraft.startedAt, examDraft.minutes, now) : null;

  return (
    <Screen
      title="Mock exam"
      subtitle={`Timed and scored like the real test: ${full.questions} questions in ${full.minutes} minutes, weighted by the official outline.`}>
      {!canUse('mockExam', isPro) ? (
        <LockedCard
          title="Mock exams are part of full access"
          body="Sit a full-length timed exam, see your score against the passing benchmark, and get a breakdown by topic."
        />
      ) : (
        <>
          {examDraft ? (
            <Card>
              <ThemedText type="smallBold">Exam in progress</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {examDraft.answers.filter((a) => a !== null).length} of{' '}
                {examDraft.questionIds.length} answered ·{' '}
                {left === 0
                  ? 'time is up; open it to see your results'
                  : `${formatClock(left ?? 0)} left`}
              </ThemedText>
              <Button
                title={left === 0 ? 'See results' : 'Resume exam'}
                onPress={() => router.push({ pathname: '/exam-session', params: { resume: '1' } })}
              />
              <Button
                title={confirmDiscard ? 'Tap again to discard it' : 'Discard this exam'}
                variant="danger"
                onPress={async () => {
                  if (!confirmDiscard) return setConfirmDiscard(true);
                  await setValue(EXAM_DRAFT_KEY, null);
                  setConfirmDiscard(false);
                  reload();
                }}
              />
            </Card>
          ) : (
            <Card>
              <ThemedText type="smallBold">Start an exam</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Answers aren&apos;t marked until you submit. Flag questions to come back to, and use
                the grid to jump around. The clock keeps running if you leave.
              </ThemedText>
              <Button
                title={`Full exam · ${full.questions} questions · ${full.minutes} min`}
                onPress={() => start('full')}
              />
              <Button
                title={`Half exam · ${half.questions} questions · ${half.minutes} min`}
                variant="secondary"
                onPress={() => start('half')}
              />
            </Card>
          )}

          <Card>
            <ThemedText type="smallBold">Past exams</ThemedText>
            {exams.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Your results will appear here.
              </ThemedText>
            ) : (
              exams.slice(0, 10).map((e) => {
                const pct = percent(e.correct, e.total);
                const passed = pct >= pack.mockExam.passPercent;
                return (
                  <ThemedText key={e.id} type="small">
                    <ThemedText
                      type="smallBold"
                      style={{ color: passed ? theme.success : theme.danger }}>
                      {passed ? '✓' : '✗'} {pct}%
                    </ThemedText>{' '}
                    {e.correct}/{e.total} · {new Date(e.finishedAt).toLocaleDateString()}
                  </ThemedText>
                );
              })
            )}
          </Card>
        </>
      )}

      <Card>
        <ThemedText type="smallBold">The real exam</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {pack.exam.onScreen} questions on screen ({pack.exam.generalScored} general +{' '}
          {pack.exam.texasScored} Texas scored, plus {pack.exam.pretest} unscored pretest) in{' '}
          {pack.exam.minutes} minutes. Pass with a scaled score of {pack.passMark}. The mock exam
          uses the {pack.exam.scored} scored questions only.
        </ThemedText>
      </Card>
    </Screen>
  );
}
