import type { BlueprintSection, Question } from '@/content/types';
import { computeReadiness, READINESS_WINDOW } from '@/quiz/readiness';
import type { Attempt } from '@/storage/types';

const blueprint: BlueprintSection[] = [
  { code: 'AAA', topic: 'A', part: 'general', section: 'G-I', scoredItems: 3 },
  { code: 'BBB', topic: 'B', part: 'texas', section: 'TX-I', scoredItems: 1 },
];

const q = (id: string, topic: string): Question => ({
  id,
  topic,
  q: `Question ${id}?`,
  choices: ['a', 'b', 'c', 'd'],
  answer: 0,
  explain: 'Because.',
});

const bank = [q('A1', 'A'), q('A2', 'A'), q('B1', 'B'), q('B2', 'B')];
let t = 0;
const at = (questionId: string, correct: boolean): Attempt => ({
  questionId,
  correct,
  mode: 'practice',
  sessionId: 's',
  answeredAt: ++t,
});

describe('computeReadiness', () => {
  it('is 0 and not ready with no answers', () => {
    const r = computeReadiness([], bank, blueprint);
    expect(r.estimate).toBe(0);
    expect(r.ready).toBe(false);
    expect(r.minCoverage).toBe(0);
  });

  it('weights topic accuracy by exam share', () => {
    // A: 100% (weight 0.75), B: 0% (weight 0.25) → 75
    const r = computeReadiness([at('A1', true), at('B1', false)], bank, blueprint);
    expect(r.estimate).toBe(75);
  });

  it('counts only the last 20 answers per topic', () => {
    const old = Array.from({ length: 30 }, () => at('A1', false));
    const recent = Array.from({ length: READINESS_WINDOW }, () => at('A1', true));
    const r = computeReadiness([...old, ...recent], bank, blueprint);
    expect(r.topics[0].accuracy).toBe(100);
  });

  it('needs both the estimate and coverage to be ready', () => {
    const allRight = [at('A1', true), at('A2', true), at('B1', true)];
    const partial = computeReadiness(allRight, bank, blueprint);
    expect(partial.estimate).toBe(100);
    expect(partial.minCoverage).toBe(50); // B: 1 of 2 seen
    expect(partial.ready).toBe(false);

    const full = computeReadiness([...allRight, at('B2', true)], bank, blueprint);
    expect(full.ready).toBe(true);
  });

  it('ignores answers to questions no longer in the bank', () => {
    const r = computeReadiness([at('GONE', true)], bank, blueprint);
    expect(r.answered).toBe(0);
  });
});
