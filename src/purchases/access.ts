import type { Pack } from '@/content/types';

/**
 * Free vs paid (ios/PLAN.md §2). Free: the diagnostic, one topic's practice, the glossary,
 * the readiness teaser and reporting. Everything else needs the one-time unlock.
 */
export const FREE_TOPIC_CODE = 'SOC';

export type Feature =
  | 'diagnostic'
  | 'glossary'
  | 'report'
  | 'readinessDetail'
  | 'mixedPractice'
  | 'mockExam'
  | 'review';

const FREE_FEATURES: ReadonlySet<Feature> = new Set(['diagnostic', 'glossary', 'report']);

export function canUse(feature: Feature, isPro: boolean): boolean {
  return isPro || FREE_FEATURES.has(feature);
}

export function canPracticeTopic(code: string, isPro: boolean): boolean {
  return isPro || code === FREE_TOPIC_CODE;
}

export function freeTopicName(pack: Pick<Pack, 'blueprint'>): string {
  return pack.blueprint.find((b) => b.code === FREE_TOPIC_CODE)?.topic ?? 'one topic';
}
