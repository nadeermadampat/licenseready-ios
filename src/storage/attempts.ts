/**
 * Answer history on iOS/Android, stored with expo-sqlite (bundled in Expo Go).
 * The browser preview uses `attempts.web.ts` instead (same exported API).
 */
import { getDb } from './db';
import type { Attempt, NewAttempt } from './types';

/** Saves an answer, stamped with the current time. */
export async function addAttempt(input: NewAttempt): Promise<void> {
  const attempt: Attempt = { ...input, answeredAt: Date.now() };
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO attempts (question_id, correct, mode, session_id, answered_at) VALUES (?, ?, ?, ?, ?)',
    attempt.questionId,
    attempt.correct ? 1 : 0,
    attempt.mode,
    attempt.sessionId,
    attempt.answeredAt,
  );
}

type Row = {
  question_id: string;
  correct: number;
  mode: Attempt['mode'];
  session_id: string;
  answered_at: number;
};

/** All attempts, oldest first. */
export async function listAttempts(): Promise<Attempt[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(
    'SELECT question_id, correct, mode, session_id, answered_at FROM attempts ORDER BY answered_at, id',
  );
  return rows.map((r) => ({
    questionId: r.question_id,
    correct: r.correct === 1,
    mode: r.mode,
    sessionId: r.session_id,
    answeredAt: r.answered_at,
  }));
}

export async function clearAttempts(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM attempts');
}
