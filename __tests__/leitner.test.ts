import {
  addDays,
  BOX_INTERVAL_DAYS,
  dueItems,
  MAX_BOX,
  nextReview,
  startOfDay,
} from '@/quiz/leitner';

const NOW = new Date(2026, 11, 2, 15, 30).getTime(); // 2 Dec 2026, 3:30 pm local

describe('nextReview', () => {
  it('ignores a correct answer to a question that was never missed', () => {
    expect(nextReview(undefined, 'Q1', true, NOW)).toBeNull();
  });

  it('puts a missed question in box 1, due now', () => {
    expect(nextReview(undefined, 'Q1', false, NOW)).toEqual({
      questionId: 'Q1',
      box: 1,
      dueAt: NOW,
    });
  });

  it('moves up one box per correct answer, due at local midnight after the interval', () => {
    const next = nextReview({ questionId: 'Q1', box: 1, dueAt: NOW }, 'Q1', true, NOW);
    expect(next?.box).toBe(2);
    expect(next?.dueAt).toBe(new Date(2026, 11, 2 + BOX_INTERVAL_DAYS[1]).getTime());
  });

  it('sends a miss from any box back to box 1', () => {
    expect(nextReview({ questionId: 'Q1', box: 4, dueAt: 0 }, 'Q1', false, NOW)?.box).toBe(1);
  });

  it('graduates a question answered right in the top box', () => {
    expect(nextReview({ questionId: 'Q1', box: MAX_BOX, dueAt: 0 }, 'Q1', true, NOW)).toBeNull();
  });
});

describe('dueItems', () => {
  it('includes anything due before the end of today, earliest first', () => {
    const items = [
      { questionId: 'later', box: 2, dueAt: addDays(NOW, 3) },
      { questionId: 'tonight', box: 1, dueAt: startOfDay(NOW) + 23 * 3_600_000 },
      { questionId: 'overdue', box: 3, dueAt: NOW - 86_400_000 },
    ];
    expect(dueItems(items, NOW).map((i) => i.questionId)).toEqual(['overdue', 'tonight']);
  });
});
