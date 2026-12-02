import type { ReviewItem } from '@/storage/types';

/**
 * Leitner spaced repetition. A missed question enters box 1 and is due straight away.
 * Each correct answer moves it up a box and pushes the next review further out; a miss
 * sends it back to box 1. A correct answer in the top box graduates it out of the queue.
 */
export const BOX_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length;

/** Local midnight at the start of the day containing `time`. */
export function startOfDay(time: number): number {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Local midnight `days` days after the day containing `time` (DST-safe). */
export function addDays(time: number, days: number): number {
  const d = new Date(startOfDay(time));
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/**
 * The question's review state after an answer. Returns null when the question is not (or no
 * longer) in the queue: answered right without ever being missed, or graduated.
 */
export function nextReview(
  current: ReviewItem | undefined,
  questionId: string,
  correct: boolean,
  now: number,
): ReviewItem | null {
  if (!correct) return { questionId, box: 1, dueAt: now };
  if (!current) return null;
  if (current.box >= MAX_BOX) return null;
  const box = current.box + 1;
  return { questionId, box, dueAt: addDays(now, BOX_INTERVAL_DAYS[box - 1]) };
}

/** Items due by the end of today, earliest first. */
export function dueItems(items: ReviewItem[], now: number): ReviewItem[] {
  const endOfToday = addDays(now, 1);
  return items.filter((i) => i.dueAt < endOfToday).sort((a, b) => a.dueAt - b.dueAt);
}
