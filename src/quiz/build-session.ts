import { getDiagnosticQuestions, pack, questions, type Question } from '@/content';
import type { Attempt, Flag, ReviewItem } from '@/storage/types';

import { dueItems } from './leitner';
import { shuffle } from './shuffle';

/**
 * Question-by-question runs with instant feedback (the timed mock exam is separate):
 * - practice: one topic or all, unseen first
 * - diagnostic: the fixed free set
 * - due: the spaced-repetition queue for today
 * - missed: questions whose latest answer was wrong
 * - flagged: questions the user flagged
 */
export type SessionMode = 'practice' | 'diagnostic' | 'due' | 'missed' | 'flagged';

export const SESSION_MODES: readonly SessionMode[] = [
  'practice',
  'diagnostic',
  'due',
  'missed',
  'flagged',
];

/** Default questions per practice run (fewer if the topic has fewer). */
export const PRACTICE_SIZE = 10;
export const PRACTICE_SIZES = [10, 20, 40] as const;
/** Most questions in one review run. */
export const REVIEW_SIZE = 20;
/** `topic` route param meaning "every topic". */
export const ALL_TOPICS = 'all';

export function topicForCode(code: string | undefined): string | null {
  if (!code || code === ALL_TOPICS) return null;
  return pack.blueprint.find((b) => b.code === code)?.topic ?? null;
}

export function codeForTopic(topic: string): string {
  return pack.blueprint.find((b) => b.topic === topic)?.code ?? ALL_TOPICS;
}

/** Latest result per question (history is oldest-first). */
export function latestResults(history: Attempt[]): Map<string, boolean> {
  const latest = new Map<string, boolean>();
  for (const a of history) latest.set(a.questionId, a.correct);
  return latest;
}

/**
 * Practice picks unseen questions first, then ones missed last time, then ones already
 * answered correctly; each group is shuffled.
 */
export function buildPracticeSet(
  topicCode: string | undefined,
  history: Attempt[],
  size = PRACTICE_SIZE,
  bank: readonly Question[] = questions,
): Question[] {
  const topic = topicForCode(topicCode);
  const pool = topic ? bank.filter((q) => q.topic === topic) : [...bank];
  const latest = latestResults(history);
  const unseen = pool.filter((q) => !latest.has(q.id));
  const missed = pool.filter((q) => latest.get(q.id) === false);
  const known = pool.filter((q) => latest.get(q.id) === true);
  return [...shuffle(unseen), ...shuffle(missed), ...shuffle(known)].slice(0, size);
}

/** The free diagnostic: the same fixed set every time, so scores are comparable. */
export function buildDiagnosticSet(): Question[] {
  return getDiagnosticQuestions();
}

const byIds = (ids: string[], bank: readonly Question[]) => {
  const map = new Map(bank.map((q) => [q.id, q]));
  return ids.map((id) => map.get(id)).filter((q): q is Question => !!q);
};

export function buildDueSet(
  review: ReviewItem[],
  now: number,
  bank: readonly Question[] = questions,
): Question[] {
  return byIds(
    dueItems(review, now).map((r) => r.questionId),
    bank,
  ).slice(0, REVIEW_SIZE);
}

export function missedIds(history: Attempt[]): string[] {
  return [...latestResults(history)].filter(([, ok]) => !ok).map(([id]) => id);
}

export function buildMissedSet(
  history: Attempt[],
  bank: readonly Question[] = questions,
): Question[] {
  return shuffle(byIds(missedIds(history), bank)).slice(0, REVIEW_SIZE);
}

export function buildFlaggedSet(flags: Flag[], bank: readonly Question[] = questions): Question[] {
  return byIds(
    flags.map((f) => f.questionId),
    bank,
  ).slice(0, REVIEW_SIZE);
}

export function newSessionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
