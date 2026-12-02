import { getQuestion, getQuestionsByTopic, pack, questions } from '@/content';

import type { Attempt } from './types';

export type TopicStats = {
  topic: string;
  total: number;
  /** Distinct questions answered at least once. */
  seen: number;
  /** Of the seen questions, how many were right on the most recent try. */
  correctLatest: number;
};

/** Most recent attempt per question. */
function latestByQuestion(attempts: Attempt[]): Map<string, Attempt> {
  const latest = new Map<string, Attempt>();
  for (const a of attempts) {
    const prev = latest.get(a.questionId);
    if (!prev || a.answeredAt >= prev.answeredAt) latest.set(a.questionId, a);
  }
  return latest;
}

export function getTopicStats(attempts: Attempt[]): TopicStats[] {
  const latest = latestByQuestion(attempts);
  return pack.topics.map((topic) => {
    const inTopic = getQuestionsByTopic(topic);
    let seen = 0;
    let correctLatest = 0;
    for (const q of inTopic) {
      const a = latest.get(q.id);
      if (!a) continue;
      seen++;
      if (a.correct) correctLatest++;
    }
    return { topic, total: inTopic.length, seen, correctLatest };
  });
}

export type OverallStats = { answered: number; seen: number; correctLatest: number };

export function getOverallStats(attempts: Attempt[]): OverallStats {
  const latest = latestByQuestion(attempts);
  let correctLatest = 0;
  for (const a of latest.values()) if (a.correct && getQuestion(a.questionId)) correctLatest++;
  const seen = [...latest.keys()].filter((id) => getQuestion(id)).length;
  return { answered: attempts.length, seen, correctLatest };
}

export type TopicScore = { topic: string; correct: number; total: number };

export type SessionResult = {
  sessionId: string;
  correct: number;
  total: number;
  finishedAt: number;
  byTopic: TopicScore[];
};

/** Scores one session's answers, grouped by topic in outline order. */
export function scoreSession(sessionAttempts: Attempt[]): Omit<SessionResult, 'sessionId'> {
  const byTopic = new Map<string, TopicScore>();
  let correct = 0;
  for (const a of sessionAttempts) {
    const q = getQuestion(a.questionId);
    if (!q) continue;
    const t = byTopic.get(q.topic) ?? { topic: q.topic, correct: 0, total: 0 };
    t.total++;
    if (a.correct) {
      t.correct++;
      correct++;
    }
    byTopic.set(q.topic, t);
  }
  const order = new Map(pack.topics.map((t, i) => [t, i]));
  return {
    correct,
    total: [...byTopic.values()].reduce((n, t) => n + t.total, 0),
    finishedAt: Math.max(0, ...sessionAttempts.map((a) => a.answeredAt)),
    byTopic: [...byTopic.values()].sort(
      (a, b) => (order.get(a.topic) ?? 0) - (order.get(b.topic) ?? 0),
    ),
  };
}

/** The most recent diagnostic that was answered all the way through, if any. */
export function getLastDiagnostic(attempts: Attempt[]): SessionResult | null {
  const diagnosticSize = questions.filter((q) => q.diagnostic).length;
  const sessions = new Map<string, Attempt[]>();
  for (const a of attempts) {
    if (a.mode !== 'diagnostic') continue;
    sessions.set(a.sessionId, [...(sessions.get(a.sessionId) ?? []), a]);
  }
  let best: SessionResult | null = null;
  for (const [sessionId, list] of sessions) {
    if (new Set(list.map((a) => a.questionId)).size < diagnosticSize) continue; // abandoned
    const result = { sessionId, ...scoreSession(list) };
    if (!best || result.finishedAt > best.finishedAt) best = result;
  }
  return best;
}

export const percent = (correct: number, total: number) =>
  total > 0 ? Math.round((correct / total) * 100) : 0;

/**
 * Consecutive days with at least one answer, counting back from today. If nothing has been
 * answered yet today, the streak still counts up to yesterday (it isn't broken until midnight).
 */
export function studyStreak(attempts: Attempt[], now: number): number {
  const days = new Set(attempts.map((a) => dayKey(a.answeredAt)));
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
