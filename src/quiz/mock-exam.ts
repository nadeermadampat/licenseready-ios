import type { BlueprintSection, Question } from '@/content/types';
import type { ExamRecord, TopicResult } from '@/storage/types';

import { shuffle } from './shuffle';

export type ExamLength = 'full' | 'half';

/** Question count and minutes for each length; full matches the pack's mock exam. */
export function examSize(length: ExamLength, full: { questions: number; minutes: number }) {
  return length === 'half'
    ? { questions: Math.round(full.questions / 2), minutes: Math.round(full.minutes / 2) }
    : full;
}

/**
 * Draws `count` questions with each outline section weighted like the real exam's scored
 * items. Sections short of questions are topped up from the rest of the bank. The result is
 * grouped general-first in outline order, like the real test, and shuffled within each topic.
 */
export function buildMockExamSet(
  bank: readonly Question[],
  blueprint: BlueprintSection[],
  count: number,
  random: () => number = Math.random,
): Question[] {
  const totalItems = blueprint.reduce((n, b) => n + b.scoredItems, 0) || 1;
  const picked: Question[] = [];
  const used = new Set<string>();

  // Largest-remainder allocation so the targets add up to exactly `count`.
  const raw = blueprint.map((b) => (b.scoredItems / totalItems) * count);
  const targets = raw.map(Math.floor);
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac);
  for (let k = 0; targets.reduce((n, t) => n + t, 0) < count; k++) {
    targets[order[k % order.length].i]++;
  }

  blueprint.forEach((b, i) => {
    const pool = shuffle(
      bank.filter((q) => q.topic === b.topic),
      random,
    ).slice(0, targets[i]);
    for (const q of pool) used.add(q.id);
    picked.push(...pool);
  });

  if (picked.length < count) {
    const extra = shuffle(
      bank.filter((q) => !used.has(q.id)),
      random,
    ).slice(0, count - picked.length);
    picked.push(...extra);
  }

  const rank = new Map(blueprint.map((b, i) => [b.topic, i]));
  return picked.sort((a, b) => (rank.get(a.topic) ?? 99) - (rank.get(b.topic) ?? 99));
}

/** Scores a submitted exam. Blank answers count as wrong, as on the real test. */
export function scoreExam(
  items: readonly Question[],
  answers: readonly (number | null)[],
  topicOrder: string[],
): Pick<ExamRecord, 'correct' | 'total' | 'unanswered' | 'byTopic'> {
  const byTopic = new Map<string, TopicResult>();
  let correct = 0;
  let unanswered = 0;
  items.forEach((q, i) => {
    const t = byTopic.get(q.topic) ?? { topic: q.topic, correct: 0, total: 0 };
    t.total++;
    const a = answers[i];
    if (a === null || a === undefined) unanswered++;
    else if (a === q.answer) {
      t.correct++;
      correct++;
    }
    byTopic.set(q.topic, t);
  });
  const rank = new Map(topicOrder.map((t, i) => [t, i]));
  return {
    correct,
    total: items.length,
    unanswered,
    byTopic: [...byTopic.values()].sort(
      (a, b) => (rank.get(a.topic) ?? 99) - (rank.get(b.topic) ?? 99),
    ),
  };
}

/** Whole seconds left, never below 0. */
export function secondsLeft(startedAt: number, minutes: number, now: number): number {
  return Math.max(0, Math.ceil((startedAt + minutes * 60_000 - now) / 1000));
}

export function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}
