import { nextReview } from '@/quiz/leitner';
import { addAttempt } from '@/storage/attempts';
import { listReview, saveReview } from '@/storage/progress';
import type { NewAttempt } from '@/storage/types';

/**
 * Saves one answer and moves the question through the spaced-repetition boxes.
 * Errors are logged, never thrown: a failed save must not interrupt studying.
 */
export async function recordAnswer(input: NewAttempt): Promise<void> {
  try {
    await addAttempt(input);
    const current = (await listReview()).find((r) => r.questionId === input.questionId);
    const next = nextReview(current, input.questionId, input.correct, Date.now());
    if (current || next) await saveReview(input.questionId, next);
  } catch (error) {
    console.warn('Could not save answer', error);
  }
}

/**
 * Puts a question the user never answered (a blank on a mock exam) into the review queue
 * without recording an attempt, so it doesn't count as "seen" for coverage or readiness.
 */
export async function queueForReview(questionId: string): Promise<void> {
  try {
    const current = (await listReview()).find((r) => r.questionId === questionId);
    await saveReview(questionId, nextReview(current, questionId, false, Date.now()));
  } catch (error) {
    console.warn('Could not queue question for review', error);
  }
}
