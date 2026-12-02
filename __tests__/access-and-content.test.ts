import { getDiagnosticQuestions, glossary, pack, questions } from '@/content';
import { canPracticeTopic, canUse, FREE_TOPIC_CODE } from '@/purchases/access';
import { buildPracticeSet, missedIds } from '@/quiz/build-session';
import { studyStreak } from '@/storage/stats';
import type { Attempt } from '@/storage/types';

describe('free vs paid', () => {
  it('keeps the diagnostic, glossary and reporting free', () => {
    for (const f of ['diagnostic', 'glossary', 'report'] as const)
      expect(canUse(f, false)).toBe(true);
  });
  it('locks mock exams, review, mixed practice and readiness detail', () => {
    for (const f of ['mockExam', 'review', 'mixedPractice', 'readinessDetail'] as const) {
      expect(canUse(f, false)).toBe(false);
      expect(canUse(f, true)).toBe(true);
    }
  });
  it('allows exactly one free practice topic, which exists in the pack', () => {
    expect(pack.blueprint.some((b) => b.code === FREE_TOPIC_CODE)).toBe(true);
    const free = pack.blueprint.filter((b) => canPracticeTopic(b.code, false));
    expect(free.map((b) => b.code)).toEqual([FREE_TOPIC_CODE]);
    expect(pack.blueprint.every((b) => canPracticeTopic(b.code, true))).toBe(true);
  });
});

describe('bundled content', () => {
  it('has well-formed questions', () => {
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.choices).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(pack.topics).toContain(q.topic);
    }
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });
  it('ships the 25-question diagnostic', () => {
    expect(getDiagnosticQuestions()).toHaveLength(25);
  });
  it('strips reviewer-only fields', () => {
    for (const q of questions) {
      for (const k of ['ref', 'status', 'review', 'draftNotes', 'origin', 'batch']) {
        expect(q).not.toHaveProperty(k);
      }
    }
  });
  it('has glossary terms tagged with real topic codes', () => {
    const codes = new Set(pack.blueprint.map((b) => b.code));
    for (const t of glossary) expect(codes.has(t.topic)).toBe(true);
  });
});

const attempt = (questionId: string, correct: boolean, answeredAt: number): Attempt => ({
  questionId,
  correct,
  mode: 'practice',
  sessionId: 's',
  answeredAt,
});

describe('practice selection', () => {
  it('serves unseen questions before seen ones', () => {
    const topic = pack.blueprint[0];
    const inTopic = questions.filter((q) => q.topic === topic.topic);
    const history = inTopic.slice(0, 3).map((q, i) => attempt(q.id, true, i));
    const set = buildPracticeSet(topic.code, history, inTopic.length - 3);
    expect(set.some((q) => history.some((h) => h.questionId === q.id))).toBe(false);
  });
  it('lists questions whose latest answer was wrong', () => {
    const h = [
      attempt('A', false, 1),
      attempt('A', true, 2),
      attempt('B', true, 3),
      attempt('B', false, 4),
    ];
    expect(missedIds(h)).toEqual(['B']);
  });
});

describe('studyStreak', () => {
  const day = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
  it('counts consecutive days ending today', () => {
    const h = [attempt('A', true, day(1)), attempt('A', true, day(2)), attempt('A', true, day(3))];
    expect(studyStreak(h, day(3, 20))).toBe(3);
  });
  it("isn't broken until the day is over", () => {
    const h = [attempt('A', true, day(1)), attempt('A', true, day(2))];
    expect(studyStreak(h, day(3, 8))).toBe(2);
  });
  it('resets after a missed day', () => {
    const h = [attempt('A', true, day(1))];
    expect(studyStreak(h, day(3))).toBe(0);
  });
});
