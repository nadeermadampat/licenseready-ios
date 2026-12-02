import { pack, questions } from '@/content';
import { buildMockExamSet, examSize, formatClock, scoreExam, secondsLeft } from '@/quiz/mock-exam';

describe('buildMockExamSet', () => {
  const set = buildMockExamSet(questions, pack.blueprint, pack.mockExam.questions);

  it('has the configured number of distinct questions', () => {
    expect(set).toHaveLength(Math.min(pack.mockExam.questions, questions.length));
    expect(new Set(set.map((q) => q.id)).size).toBe(set.length);
  });

  it('follows the exam weights per topic (within the bank available)', () => {
    const total = pack.blueprint.reduce((n, b) => n + b.scoredItems, 0);
    for (const b of pack.blueprint) {
      const got = set.filter((q) => q.topic === b.topic).length;
      const available = questions.filter((q) => q.topic === b.topic).length;
      const target = (b.scoredItems / total) * set.length;
      expect(got).toBeLessThanOrEqual(available);
      if (available >= Math.ceil(target)) expect(Math.abs(got - target)).toBeLessThanOrEqual(1);
    }
  });

  it('is grouped in outline order', () => {
    const rank = new Map(pack.blueprint.map((b, i) => [b.topic, i]));
    const ranks = set.map((q) => rank.get(q.topic) ?? 99);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('tops up from other topics when a topic is short', () => {
    const small = questions.filter((q) => q.topic === pack.blueprint[0].topic).slice(0, 2);
    const others = questions.filter((q) => q.topic !== pack.blueprint[0].topic);
    const s = buildMockExamSet([...small, ...others], pack.blueprint, 50);
    expect(s).toHaveLength(50);
  });
});

describe('scoreExam', () => {
  const items = questions.slice(0, 4);
  it('counts blanks as wrong and reports them', () => {
    const answers = [items[0].answer, (items[1].answer + 1) % 4, null, items[3].answer];
    const r = scoreExam(items, answers, pack.topics);
    expect(r).toMatchObject({ correct: 2, total: 4, unanswered: 1 });
    expect(r.byTopic.reduce((n, t) => n + t.total, 0)).toBe(4);
  });
});

describe('timing helpers', () => {
  it('halves the exam for the half length', () => {
    expect(examSize('half', { questions: 130, minutes: 150 })).toEqual({
      questions: 65,
      minutes: 75,
    });
  });
  it('never goes below zero seconds', () => {
    expect(secondsLeft(0, 1, 120_000)).toBe(0);
    expect(secondsLeft(0, 1, 30_000)).toBe(30);
  });
  it('formats the clock', () => {
    expect(formatClock(9000)).toBe('2:30:00');
    expect(formatClock(65)).toBe('1:05');
  });
});
