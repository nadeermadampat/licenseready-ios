import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceButton, type ChoiceState } from '@/components/choice-button';
import { ModalHeader } from '@/components/modal-header';
import { LETTERS, MissedCard, QuestionTools } from '@/components/question-parts';
import { ProgressBar, TopicBar } from '@/components/progress-bar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { pack, type Question } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import {
  buildDiagnosticSet,
  buildDueSet,
  buildFlaggedSet,
  buildMissedSet,
  buildPracticeSet,
  newSessionId,
  PRACTICE_SIZE,
  SESSION_MODES,
  topicForCode,
  type SessionMode,
} from '@/quiz/build-session';
import { answerHaptic } from '@/services/haptics';
import { recordAnswer } from '@/services/record';
import { listAttempts } from '@/storage/attempts';
import { listFlags, listReview, setFlag } from '@/storage/progress';
import { percent, scoreSession } from '@/storage/stats';
import type { Attempt, AttemptMode } from '@/storage/types';

const TITLES: Record<SessionMode, string> = {
  practice: 'Mixed practice',
  diagnostic: 'Diagnostic',
  due: 'Due for review',
  missed: 'Missed questions',
  flagged: 'Flagged questions',
};

const EMPTY: Record<SessionMode, string> = {
  practice: 'No questions in this topic yet.',
  diagnostic: 'No diagnostic questions in this pack.',
  due: 'Nothing is due. Come back tomorrow.',
  missed: 'No missed questions. Nice work.',
  flagged: 'You have not flagged any questions.',
};

type Answer = { question: Question; picked: number; correct: boolean };

async function buildSet(mode: SessionMode, topic: string | undefined, size: number) {
  switch (mode) {
    case 'diagnostic':
      return buildDiagnosticSet();
    case 'due':
      return buildDueSet(await listReview(), Date.now());
    case 'missed':
      return buildMissedSet(await listAttempts());
    case 'flagged':
      return buildFlaggedSet(await listFlags());
    default:
      return buildPracticeSet(topic, await listAttempts().catch(() => [] as Attempt[]), size);
  }
}

const attemptMode = (mode: SessionMode): AttemptMode =>
  mode === 'practice' || mode === 'diagnostic' ? mode : 'review';

export default function SessionScreen() {
  const params = useLocalSearchParams<{ mode?: string; topic?: string; size?: string }>();
  const mode: SessionMode = SESSION_MODES.includes(params.mode as SessionMode)
    ? (params.mode as SessionMode)
    : 'practice';
  const size = Math.min(100, Math.max(1, Number(params.size) || PRACTICE_SIZE));
  const topicName = mode === 'practice' ? topicForCode(params.topic) : null;
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [sessionKey, setSessionKey] = useState(0); // bump to start a fresh run
  const [items, setItems] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [finished, setFinished] = useState(false);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const sessionId = useRef(''); // assigned when each run is built
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let active = true;
    sessionId.current = newSessionId();
    Promise.all([buildSet(mode, params.topic, size), listFlags().catch(() => [])]).then(
      ([set, flags]) => {
        if (!active) return;
        setItems(set);
        setFlagged(new Set(flags.map((f) => f.questionId)));
        setIndex(0);
        setPicked(null);
        setAnswers([]);
        setFinished(false);
      },
    );
    return () => {
      active = false;
    };
  }, [mode, params.topic, size, sessionKey]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const title = topicName ?? TITLES[mode];
  const question = items?.[index];

  const choose = (choice: number) => {
    if (!question || picked !== null) return;
    const correct = choice === question.answer;
    setPicked(choice);
    setAnswers((prev) => [...prev, { question, picked: choice, correct }]);
    answerHaptic(correct);
    recordAnswer({
      questionId: question.id,
      correct,
      mode: attemptMode(mode),
      sessionId: sessionId.current,
    });
    // Bring the feedback into view on small screens.
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const toggleFlag = (id: string) => {
    const next = !flagged.has(id);
    setFlagged((prev) => {
      const s = new Set(prev);
      if (next) s.add(id);
      else s.delete(id);
      return s;
    });
    setFlag(id, next).catch((error) => console.warn('Could not save flag', error));
  };

  const next = () => {
    if (!items) return;
    if (index + 1 >= items.length) setFinished(true);
    else {
      setIndex(index + 1);
      setPicked(null);
    }
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const choiceState = (i: number): ChoiceState => {
    if (picked === null || !question) return 'idle';
    if (i === question.answer) return 'correct';
    if (i === picked) return 'wrong';
    return 'dimmed';
  };

  return (
    <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
      <ModalHeader
        title={title}
        closeLabel={finished ? 'Done' : 'End'}
        onClose={close}
        right={
          <ThemedText type="small" themeColor="textSecondary">
            {items && items.length > 0 && !finished ? `${index + 1} / ${items.length}` : ''}
          </ThemedText>
        }
      />
      {items && items.length > 0 && !finished ? (
        <View style={styles.progress}>
          <ProgressBar
            height={4}
            value={((index + (picked !== null ? 1 : 0)) / items.length) * 100}
          />
        </View>
      ) : null}

      {!items ? (
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary">Preparing questions…</ThemedText>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <ThemedText themeColor="textSecondary">{EMPTY[mode]}</ThemedText>
          <Button title="Close" variant="secondary" onPress={close} />
        </View>
      ) : finished ? (
        <Results
          mode={mode}
          answers={answers}
          bottomInset={insets.bottom}
          onAgain={() => setSessionKey((k) => k + 1)}
          onDone={close}
        />
      ) : question ? (
        <>
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}>
            <View style={styles.column}>
              <ThemedText type="small" themeColor="textSecondary">
                {question.topic}
              </ThemedText>
              <ThemedText style={styles.stem} accessibilityRole="header">
                {question.q}
              </ThemedText>
              <View style={styles.choices}>
                {question.choices.map((text, i) => (
                  <ChoiceButton
                    key={i}
                    letter={LETTERS[i]}
                    text={text}
                    state={choiceState(i)}
                    disabled={picked !== null}
                    onPress={() => choose(i)}
                  />
                ))}
              </View>
              {picked !== null ? (
                <Feedback correct={picked === question.answer} explain={question.explain} />
              ) : null}
              <QuestionTools
                flagged={flagged.has(question.id)}
                onFlag={() => toggleFlag(question.id)}
                onReport={() =>
                  router.push({ pathname: '/report', params: { questionId: question.id } })
                }
              />
            </View>
          </ScrollView>
          {picked !== null ? (
            <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.three }]}>
              <View style={styles.column}>
                <Button
                  title={index + 1 >= items.length ? 'See results' : 'Next question'}
                  onPress={next}
                />
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </ThemedView>
  );
}

function Feedback({ correct, explain }: { correct: boolean; explain: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.feedback,
        {
          backgroundColor: correct ? theme.successBackground : theme.dangerBackground,
          borderColor: correct ? theme.success : theme.danger,
        },
      ]}>
      <ThemedText type="smallBold" style={{ color: correct ? theme.success : theme.danger }}>
        {correct ? '✓ Correct' : '✗ Not quite'}
      </ThemedText>
      <ThemedText type="small">{explain}</ThemedText>
    </View>
  );
}

type ResultsProps = {
  mode: SessionMode;
  answers: Answer[];
  bottomInset: number;
  onAgain: () => void;
  onDone: () => void;
};

function Results({ mode, answers, bottomInset, onAgain, onDone }: ResultsProps) {
  const theme = useTheme();
  const score = useMemo(
    () =>
      scoreSession(
        answers.map((a) => ({
          questionId: a.question.id,
          correct: a.correct,
          mode: attemptMode(mode),
          sessionId: '',
          answeredAt: 0,
        })),
      ),
    [answers, mode],
  );
  const pct = percent(score.correct, score.total);
  const passed = pct >= pack.mockExam.passPercent;
  const missed = answers.filter((a) => !a.correct);
  const again =
    mode === 'diagnostic'
      ? 'Retake diagnostic'
      : mode === 'practice'
        ? 'Practice again'
        : 'Go again';

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + Spacing.five }]}>
      <View style={styles.column}>
        <View style={styles.scoreBlock} accessible accessibilityLabel={`Score ${pct} percent`}>
          <ThemedText type="title">{pct}%</ThemedText>
          <ThemedText themeColor="textSecondary">
            {score.correct} of {score.total} correct
          </ThemedText>
          <ThemedText type="small" style={{ color: passed ? theme.success : theme.danger }}>
            {passed ? '✓' : '✗'} {passed ? 'At or above' : 'Below'} the {pack.mockExam.passPercent}%
            benchmark
          </ThemedText>
        </View>

        {mode === 'diagnostic' ? (
          <View style={styles.section}>
            <ThemedText type="smallBold">By topic (weakest first)</ThemedText>
            {[...score.byTopic]
              .sort((a, b) => a.correct / a.total - b.correct / b.total)
              .map((t) => (
                <TopicBar
                  key={t.topic}
                  label={t.topic}
                  detail={`${t.correct}/${t.total}`}
                  value={percent(t.correct, t.total)}
                  goal={pack.mockExam.passPercent}
                />
              ))}
          </View>
        ) : null}

        {missed.length > 0 ? (
          <View style={styles.section}>
            <ThemedText type="smallBold">Review what you missed</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Missed questions go into your review queue and come back until you get them right.
            </ThemedText>
            {missed.map(({ question, picked }) => (
              <MissedCard key={question.id} question={question} picked={picked} />
            ))}
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button title={again} onPress={onAgain} />
          <Button title="Done" variant="secondary" onPress={onDone} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  progress: { marginHorizontal: Spacing.three },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  scrollContent: { padding: Spacing.three, paddingBottom: Spacing.five, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  stem: { fontSize: 19, lineHeight: 27, fontWeight: 600 },
  choices: { gap: Spacing.two },
  feedback: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  bottomBar: { paddingTop: Spacing.three, paddingHorizontal: Spacing.three, alignItems: 'center' },
  scoreBlock: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.four },
  section: { gap: Spacing.two },
  actions: { gap: Spacing.two, paddingTop: Spacing.two },
});
