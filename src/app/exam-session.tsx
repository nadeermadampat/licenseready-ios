import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceButton } from '@/components/choice-button';
import { ModalHeader } from '@/components/modal-header';
import { ProgressBar, TopicBar } from '@/components/progress-bar';
import { LETTERS, MissedCard } from '@/components/question-parts';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getQuestion, pack, questions, type Question } from '@/content';
import { EXAM_DRAFT_KEY } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { newSessionId } from '@/quiz/build-session';
import {
  buildMockExamSet,
  examSize,
  formatClock,
  scoreExam,
  secondsLeft,
  type ExamLength,
} from '@/quiz/mock-exam';
import { selectionHaptic } from '@/services/haptics';
import { queueForReview, recordAnswer } from '@/services/record';
import { percent } from '@/storage/stats';
import { addExam, getValue, setValue } from '@/storage/progress';
import type { ExamDraft, ExamRecord } from '@/storage/types';

type Phase = 'loading' | 'missing' | 'question' | 'grid' | 'results';

/**
 * Timed mock exam in the real format: answers can be changed, nothing is marked right or
 * wrong until submit, "flag for later", a question grid, auto-submit at 0:00. The draft is
 * saved after every change, so closing the app doesn't lose the exam (the clock keeps running,
 * as it would at the test centre).
 */
export default function ExamSessionScreen() {
  const params = useLocalSearchParams<{ resume?: string; length?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [draft, setDraft] = useState<ExamDraft | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [now, setNow] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ExamRecord | null>(null);
  const submitting = useRef(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const items = useMemo(
    () => (draft?.questionIds ?? []).map((id) => getQuestion(id)).filter((q): q is Question => !!q),
    [draft?.questionIds],
  );

  // Start a new exam or resume the saved one.
  useEffect(() => {
    let active = true;
    (async () => {
      let next: ExamDraft | null = null;
      if (params.resume) {
        // Never start a new exam from a resume link (e.g. the exam was already submitted).
        next = await getValue<ExamDraft | null>(EXAM_DRAFT_KEY, null);
        if (!next) {
          if (active) setPhase('missing');
          return;
        }
      } else {
        const length: ExamLength = params.length === 'half' ? 'half' : 'full';
        const size = examSize(length, pack.mockExam);
        const set = buildMockExamSet(questions, pack.blueprint, size.questions);
        next = {
          id: newSessionId(),
          startedAt: Date.now(),
          minutes: size.minutes,
          questionIds: set.map((q) => q.id),
          answers: set.map(() => null),
          marked: set.map(() => false),
          index: 0,
        };
        await setValue(EXAM_DRAFT_KEY, next);
      }
      if (!active) return;
      setDraft(next);
      setNow(Date.now());
      setPhase('question');
    })().catch((error) => console.warn('Could not start exam', error));
    return () => {
      active = false;
    };
  }, [params.resume, params.length]);

  // Clock.
  useEffect(() => {
    if (phase === 'loading' || phase === 'missing' || phase === 'results') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const update = useCallback((change: (d: ExamDraft) => ExamDraft) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = change(prev);
      setValue(EXAM_DRAFT_KEY, next).catch((error) => console.warn('Could not save exam', error));
      return next;
    });
  }, []);

  const submit = useCallback(async () => {
    if (!draft || submitting.current) return;
    submitting.current = true;
    const finishedAt = Date.now();
    const score = scoreExam(items, draft.answers, pack.topics);
    const record: ExamRecord = {
      id: draft.id,
      startedAt: draft.startedAt,
      finishedAt,
      ...score,
    };
    setResult(record);
    setPhase('results');
    try {
      await addExam(record);
      // Answers feed progress and the review queue. Blanks go to review only: they weren't
      // answered, so they don't count toward "seen" or readiness.
      for (const [i, q] of items.entries()) {
        if (draft.answers[i] === null) {
          await queueForReview(q.id);
          continue;
        }
        await recordAnswer({
          questionId: q.id,
          correct: draft.answers[i] === q.answer,
          mode: 'exam',
          sessionId: draft.id,
        });
      }
      await setValue(EXAM_DRAFT_KEY, null);
    } catch (error) {
      console.warn('Could not save exam result', error);
    }
  }, [draft, items]);

  const remaining = draft && now ? secondsLeft(draft.startedAt, draft.minutes, now) : null;

  // Time's up: submit automatically.
  useEffect(() => {
    if (remaining === 0 && phase !== 'results') submit();
  }, [remaining, phase, submit]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/exam'));

  if (phase === 'missing') {
    return (
      <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
        <ModalHeader title="Mock exam" onClose={close} />
        <View style={[styles.flex, styles.center, styles.missing]}>
          <ThemedText themeColor="textSecondary">
            There&apos;s no exam in progress. Start a new one from the Exam tab.
          </ThemedText>
          <Button title="Close" variant="secondary" onPress={close} />
        </View>
      </ThemedView>
    );
  }

  if (phase === 'loading' || !draft) {
    return (
      <ThemedView style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <ThemedText themeColor="textSecondary">Preparing your exam…</ThemedText>
      </ThemedView>
    );
  }

  const question = items[draft.index];
  const answeredCount = draft.answers.filter((a) => a !== null).length;
  const blank = items.length - answeredCount;
  const markedCount = draft.marked.filter(Boolean).length;
  const lowTime = remaining !== null && remaining <= 300;

  const goTo = (index: number) => {
    update((d) => ({ ...d, index }));
    setPhase('question');
    setConfirming(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const clock = (
    <ThemedText
      type="smallBold"
      style={{ color: lowTime ? theme.danger : theme.text }}
      accessibilityLabel={`Time left ${formatClock(remaining ?? 0)}`}>
      {phase === 'results' ? '' : `⏱ ${formatClock(remaining ?? 0)}`}
    </ThemedText>
  );

  if (phase === 'results' && result) {
    return (
      <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
        <ModalHeader title="Exam results" closeLabel="Done" onClose={close} />
        <ExamResults
          result={result}
          items={items}
          answers={draft.answers}
          bottomInset={insets.bottom}
          onDone={close}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
      <ModalHeader
        title={
          phase === 'grid' ? 'All questions' : `Question ${draft.index + 1} of ${items.length}`
        }
        closeLabel="Exit"
        onClose={close}
        right={clock}
      />
      <View style={styles.progress}>
        <ProgressBar height={4} value={(answeredCount / items.length) * 100} />
      </View>

      {phase === 'grid' ? (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + Spacing.five }]}>
          <View style={styles.column}>
            <ThemedText type="small" themeColor="textSecondary">
              {answeredCount} answered · {blank} blank · {markedCount} flagged. Tap a number to go
              to it. Leaving the exam keeps it saved, but the clock keeps running.
            </ThemedText>
            <View style={styles.grid}>
              {items.map((q, i) => {
                const answered = draft.answers[i] !== null;
                const marked = draft.marked[i];
                return (
                  <Pressable
                    key={q.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Question ${i + 1}, ${answered ? 'answered' : 'blank'}${marked ? ', flagged' : ''}`}
                    onPress={() => goTo(i)}
                    style={({ pressed }) => [
                      styles.cell,
                      {
                        backgroundColor: answered ? theme.backgroundSelected : theme.background,
                        borderColor: marked
                          ? theme.danger
                          : i === draft.index
                            ? theme.tint
                            : theme.backgroundSelected,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText type="small">{i + 1}</ThemedText>
                    {marked ? (
                      <ThemedText style={[styles.cellFlag, { color: theme.danger }]}>⚑</ThemedText>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <SubmitBlock
              confirming={confirming}
              blank={blank}
              marked={markedCount}
              onAsk={() => setConfirming(true)}
              onCancel={() => setConfirming(false)}
              onSubmit={submit}
            />
          </View>
        </ScrollView>
      ) : question ? (
        <>
          <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.scroll}>
            <View style={styles.column}>
              <ThemedText style={styles.stem} accessibilityRole="header">
                {question.q}
              </ThemedText>
              <View style={styles.choices}>
                {question.choices.map((text, i) => (
                  <ChoiceButton
                    key={i}
                    letter={LETTERS[i]}
                    text={text}
                    state={draft.answers[draft.index] === i ? 'selected' : 'idle'}
                    disabled={false}
                    onPress={() => {
                      selectionHaptic();
                      update((d) => {
                        const answers = [...d.answers];
                        answers[d.index] = answers[d.index] === i ? null : i; // tap again to clear
                        return { ...d, answers };
                      });
                    }}
                  />
                ))}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={draft.marked[draft.index] ? 'Remove flag' : 'Flag for later'}
                accessibilityState={{ selected: draft.marked[draft.index] }}
                onPress={() =>
                  update((d) => {
                    const marked = [...d.marked];
                    marked[d.index] = !marked[d.index];
                    return { ...d, marked };
                  })
                }
                style={({ pressed }) => [styles.flagButton, pressed && styles.pressed]}>
                <ThemedText type="small" style={{ color: theme.tint }}>
                  {draft.marked[draft.index] ? '⚑ Flagged for later' : '⚐ Flag for later'}
                </ThemedText>
              </Pressable>
            </View>
          </ScrollView>
          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.three }]}>
            <View style={[styles.column, styles.navRow]}>
              <View style={styles.flex}>
                <Button
                  title="‹ Back"
                  variant="secondary"
                  disabled={draft.index === 0}
                  onPress={() => goTo(draft.index - 1)}
                />
              </View>
              <View style={styles.flex}>
                <Button title="Grid" variant="secondary" onPress={() => setPhase('grid')} />
              </View>
              <View style={styles.flex}>
                {draft.index + 1 < items.length ? (
                  <Button title="Next ›" onPress={() => goTo(draft.index + 1)} />
                ) : (
                  <Button title="Finish" onPress={() => setPhase('grid')} />
                )}
              </View>
            </View>
          </View>
        </>
      ) : null}
    </ThemedView>
  );
}

function SubmitBlock({
  confirming,
  blank,
  marked,
  onAsk,
  onCancel,
  onSubmit,
}: {
  confirming: boolean;
  blank: number;
  marked: number;
  onAsk: () => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  if (!confirming) return <Button title="Submit exam" onPress={onAsk} />;
  return (
    <ThemedView type="backgroundElement" style={styles.confirm} accessibilityLiveRegion="polite">
      <ThemedText type="smallBold">Submit your exam?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {blank > 0
          ? `${blank} question${blank === 1 ? ' is' : 's are'} blank and will count as wrong. `
          : ''}
        {marked > 0 ? `${marked} flagged for later. ` : ''}You can&apos;t change answers after
        submitting.
      </ThemedText>
      <Button title="Submit now" onPress={onSubmit} />
      <Button title="Keep working" variant="secondary" onPress={onCancel} />
    </ThemedView>
  );
}

function ExamResults({
  result,
  items,
  answers,
  bottomInset,
  onDone,
}: {
  result: ExamRecord;
  items: Question[];
  answers: (number | null)[];
  bottomInset: number;
  onDone: () => void;
}) {
  const theme = useTheme();
  const pct = percent(result.correct, result.total);
  const passed = pct >= pack.mockExam.passPercent;
  const minutesUsed = Math.max(1, Math.round((result.finishedAt - result.startedAt) / 60_000));
  const missed = items
    .map((q, i) => ({ q, picked: answers[i] }))
    .filter(({ q, picked }) => picked !== q.answer);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? missed : missed.slice(0, 10);

  return (
    <ScrollView
      contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + Spacing.five }]}>
      <View style={styles.column}>
        <View style={styles.scoreBlock} accessible accessibilityLabel={`Score ${pct} percent`}>
          <ThemedText type="title">{pct}%</ThemedText>
          <ThemedText themeColor="textSecondary">
            {result.correct} of {result.total} correct · {minutesUsed} min
          </ThemedText>
          <ThemedText type="small" style={{ color: passed ? theme.success : theme.danger }}>
            {passed ? '✓ Passing range' : '✗ Below passing'} (benchmark {pack.mockExam.passPercent}
            %)
          </ThemedText>
          {result.unanswered > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              {result.unanswered} left blank
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          The real exam reports a scaled score (pass = {pack.passMark}); this percentage is a
          practice estimate.
        </ThemedText>

        <View style={styles.section}>
          <ThemedText type="smallBold">By topic</ThemedText>
          {result.byTopic.map((t) => (
            <TopicBar
              key={t.topic}
              label={t.topic}
              detail={`${t.correct}/${t.total}`}
              value={percent(t.correct, t.total)}
              goal={pack.mockExam.passPercent}
            />
          ))}
        </View>

        {missed.length > 0 ? (
          <View style={styles.section}>
            <ThemedText type="smallBold">Missed questions ({missed.length})</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              All of them are now in your review queue.
            </ThemedText>
            {shown.map(({ q, picked }) => (
              <MissedCard key={q.id} question={q} picked={picked} />
            ))}
            {missed.length > shown.length ? (
              <Button
                title={`Show all ${missed.length}`}
                variant="secondary"
                onPress={() => setShowAll(true)}
              />
            ) : null}
          </View>
        ) : null}

        <Button title="Done" onPress={onDone} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  missing: { padding: Spacing.four, gap: Spacing.three },
  progress: { marginHorizontal: Spacing.three },
  scroll: { padding: Spacing.three, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  stem: { fontSize: 19, lineHeight: 27, fontWeight: 600 },
  choices: { gap: Spacing.two },
  flagButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  pressed: { opacity: 0.6 },
  bottomBar: { paddingTop: Spacing.three, paddingHorizontal: Spacing.three, alignItems: 'center' },
  navRow: { flexDirection: 'row', gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  cell: {
    width: 48,
    height: 48,
    borderRadius: Spacing.two,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFlag: { position: 'absolute', top: 0, right: 3, fontSize: 11 },
  confirm: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  scoreBlock: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.four },
  section: { gap: Spacing.two },
});
