import type { BlueprintSection, Question } from '@/content/types';
import type { Attempt } from '@/storage/types';

/** Recent answers per topic that count toward accuracy. */
export const READINESS_WINDOW = 20;
/** "Ready" needs an estimate at or above this… */
export const READY_ESTIMATE = 80;
/** …and at least this share of every topic's questions seen. */
export const READY_COVERAGE = 60;

export type TopicReadiness = {
  code: string;
  topic: string;
  /** Share of the real exam's scored items (0–1). */
  weight: number;
  /** % correct over the last READINESS_WINDOW answers in this topic (0 if none). */
  accuracy: number;
  recentCount: number;
  /** % of this topic's questions answered at least once. */
  coverage: number;
};

export type Readiness = {
  /** Weighted accuracy, 0–100. */
  estimate: number;
  ready: boolean;
  /** Lowest topic coverage, 0–100. */
  minCoverage: number;
  answered: number;
  topics: TopicReadiness[];
};

/**
 * Readiness = accuracy per topic over its last 20 answers, weighted by the topic's share of
 * the real exam (see ios/PLAN.md §1). Topics never practised count as 0%, so the estimate
 * only climbs as the whole outline is covered.
 */
export function computeReadiness(
  attempts: Attempt[],
  questions: readonly Question[],
  blueprint: BlueprintSection[],
): Readiness {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const totalItems = blueprint.reduce((n, b) => n + b.scoredItems, 0) || 1;
  const recent = new Map<string, boolean[]>(); // topic → answers, newest last
  const seen = new Map<string, Set<string>>();
  let answered = 0;

  for (const a of attempts) {
    const q = byId.get(a.questionId);
    if (!q) continue;
    answered++;
    const list = recent.get(q.topic) ?? [];
    list.push(a.correct);
    recent.set(q.topic, list);
    const s = seen.get(q.topic) ?? new Set<string>();
    s.add(q.id);
    seen.set(q.topic, s);
  }

  const topics = blueprint.map((b): TopicReadiness => {
    const window = (recent.get(b.topic) ?? []).slice(-READINESS_WINDOW);
    const right = window.filter(Boolean).length;
    const inTopic = questions.filter((q) => q.topic === b.topic).length;
    return {
      code: b.code,
      topic: b.topic,
      weight: b.scoredItems / totalItems,
      accuracy: window.length ? (right / window.length) * 100 : 0,
      recentCount: window.length,
      coverage: inTopic ? ((seen.get(b.topic)?.size ?? 0) / inTopic) * 100 : 100,
    };
  });

  const estimate = Math.round(topics.reduce((n, t) => n + t.accuracy * t.weight, 0));
  const minCoverage = Math.round(Math.min(...topics.map((t) => t.coverage)));
  return {
    estimate,
    ready: estimate >= READY_ESTIMATE && minCoverage >= READY_COVERAGE,
    minCoverage,
    answered,
    topics,
  };
}
