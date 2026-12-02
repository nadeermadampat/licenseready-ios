import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EarlyAccessNotice } from '@/components/early-access-notice';
import { ProgressBar, TopicBar } from '@/components/progress-bar';
import { Card, Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { getDiagnosticQuestions, glossary, pack, questions } from '@/content';
import { useNow } from '@/hooks/use-now';
import { useProgress } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { usePurchases } from '@/purchases';
import { canPracticeTopic, canUse, FREE_TOPIC_CODE } from '@/purchases/access';
import { dueItems } from '@/quiz/leitner';
import { computeReadiness, READY_COVERAGE, READY_ESTIMATE } from '@/quiz/readiness';
import { daysUntil, useAppSettings } from '@/state/app-settings';
import { getLastDiagnostic, getOverallStats, percent, studyStreak } from '@/storage/stats';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { isPro } = usePurchases();
  const { examDate } = useAppSettings();
  const { attempts, review, examDraft } = useProgress();
  const now = useNow();

  const diagnosticCount = getDiagnosticQuestions().length;
  const last = getLastDiagnostic(attempts);
  const overall = getOverallStats(attempts);
  const readiness = computeReadiness(attempts, questions, pack.blueprint);
  const streak = now ? studyStreak(attempts, now) : 0;
  const due = now ? dueItems(review, now).length : 0;
  const days = examDate && now ? daysUntil(examDate, now) : null;
  const practised = readiness.topics.filter((t) => t.recentCount > 0);
  const weakest = [...practised].sort((a, b) => a.accuracy - b.accuracy)[0] ?? null;

  // "Continue": the most useful next step.
  let cont: { label: string; href: Href } | null = null;
  if (examDraft && isPro)
    cont = {
      label: 'Resume your mock exam',
      href: { pathname: '/exam-session', params: { resume: '1' } },
    };
  else if (due > 0 && canUse('review', isPro))
    cont = {
      label: `Review ${due} due question${due === 1 ? '' : 's'}`,
      href: { pathname: '/session', params: { mode: 'due' } },
    };
  else if (attempts.length > 0) {
    const code = weakest && canPracticeTopic(weakest.code, isPro) ? weakest.code : FREE_TOPIC_CODE;
    const target = isPro ? (weakest?.code ?? 'all') : code;
    cont = {
      label: `Practice ${readiness.topics.find((t) => t.code === target)?.topic ?? 'mixed topics'}`,
      href: { pathname: '/session', params: { mode: 'practice', topic: target } },
    };
  }

  return (
    <Screen title="LicenseReady" subtitle={pack.title}>
      <EarlyAccessNotice />

      {/* Readiness + exam countdown + streak */}
      <Card>
        <View style={styles.headRow}>
          <ThemedText type="smallBold" style={styles.flex}>
            Readiness
          </ThemedText>
          {streak > 0 ? (
            <ThemedText
              type="small"
              themeColor="textSecondary"
              accessibilityLabel={`${streak} day study streak`}>
              🔥 {streak}-day streak
            </ThemedText>
          ) : null}
        </View>
        <View
          style={styles.gaugeRow}
          accessible
          accessibilityLabel={`Readiness estimate ${readiness.estimate} percent${readiness.ready ? ', ready' : ''}`}>
          <ThemedText type="title" testID="readiness-estimate">
            {readiness.estimate}%
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={{ color: readiness.ready ? theme.success : theme.textSecondary }}>
            {readiness.ready ? '✓ Ready' : readiness.answered === 0 ? 'Not started' : 'Keep going'}
          </ThemedText>
        </View>
        <ProgressBar
          value={readiness.estimate}
          color={readiness.ready ? theme.success : theme.tint}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {readiness.ready
            ? 'Your recent accuracy and coverage match a passing performance. Keep it fresh with mock exams.'
            : `Aim for ${READY_ESTIMATE}% with at least ${READY_COVERAGE}% of every topic covered (lowest now: ${readiness.minCoverage}%).`}
        </ThemedText>
        {days !== null ? (
          <ThemedText type="small" testID="exam-countdown">
            {days > 1
              ? `📅 ${days} days until your exam`
              : days === 1
                ? '📅 Your exam is tomorrow. Good luck!'
                : days === 0
                  ? '📅 Exam day. You’ve got this!'
                  : '📅 Exam date has passed. Update it in Settings.'}
          </ThemedText>
        ) : null}
        {cont ? <Button title={cont.label} onPress={() => router.push(cont.href)} /> : null}
      </Card>

      {readiness.answered > 0 ? (
        <Card>
          <ThemedText type="smallBold">By topic</ThemedText>
          {canUse('readinessDetail', isPro) ? (
            [...readiness.topics]
              .sort((a, b) => a.accuracy - b.accuracy)
              .map((t) => (
                <TopicBar
                  key={t.code}
                  label={t.topic}
                  detail={
                    t.recentCount
                      ? `${Math.round(t.accuracy)}% · ${Math.round(t.coverage)}% seen`
                      : 'not started'
                  }
                  value={t.accuracy}
                  goal={READY_ESTIMATE}
                />
              ))
          ) : (
            <>
              {weakest ? (
                <ThemedText type="small">
                  Weakest so far: {weakest.topic} ({Math.round(weakest.accuracy)}%)
                </ThemedText>
              ) : null}
              <Button
                title={`🔒 See all ${pack.topics.length} topics`}
                variant="secondary"
                onPress={() => router.push('/paywall')}
              />
            </>
          )}
        </Card>
      ) : null}

      <Card>
        <ThemedText type="smallBold">Diagnostic</ThemedText>
        {last ? (
          <ThemedText testID="diagnostic-score">
            Last score:{' '}
            <ThemedText
              type="smallBold"
              style={{
                color:
                  percent(last.correct, last.total) >= pack.mockExam.passPercent
                    ? theme.success
                    : theme.danger,
              }}>
              {percent(last.correct, last.total)}%
            </ThemedText>{' '}
            ({last.correct} of {last.total}) on {new Date(last.finishedAt).toLocaleDateString()}
          </ThemedText>
        ) : (
          <ThemedText themeColor="textSecondary">
            {diagnosticCount} questions across the exam outline. See where you stand before you
            study.
          </ThemedText>
        )}
        <Button
          title={last ? 'Retake the diagnostic' : 'Take the diagnostic'}
          variant={last ? 'secondary' : 'primary'}
          onPress={() => router.push({ pathname: '/session', params: { mode: 'diagnostic' } })}
        />
      </Card>

      <Card>
        <ThemedText type="smallBold">Your progress</ThemedText>
        <ThemedText testID="question-count">
          {overall.seen} of {questions.length} questions seen
          {overall.seen > 0 ? ` · ${percent(overall.correctLatest, overall.seen)}% correct` : ''}
        </ThemedText>
        <Button
          title="Practice by topic"
          variant="secondary"
          onPress={() => router.navigate('/practice')}
        />
        {glossary.length ? (
          <Button
            title={`Key terms (${glossary.length})`}
            variant="secondary"
            onPress={() => router.push('/glossary')}
          />
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  gaugeRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.three },
});
