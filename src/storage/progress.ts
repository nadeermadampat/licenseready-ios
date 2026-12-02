/**
 * Review boxes, flags, mock-exam results and small settings, stored in SQLite on the device.
 * The browser preview uses `progress.web.ts` (same exported API, localStorage).
 */
import { getDb } from './db';
import type { ExamRecord, Flag, ReviewItem } from './types';

// --- Spaced-repetition review -----------------------------------------------------------

export async function listReview(): Promise<ReviewItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ question_id: string; box: number; due_at: number }>(
    'SELECT question_id, box, due_at FROM review ORDER BY due_at',
  );
  return rows.map((r) => ({ questionId: r.question_id, box: r.box, dueAt: r.due_at }));
}

/** Saves the item, or removes it when `item` is null (graduated). */
export async function saveReview(questionId: string, item: ReviewItem | null): Promise<void> {
  const db = await getDb();
  if (!item) {
    await db.runAsync('DELETE FROM review WHERE question_id = ?', questionId);
    return;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO review (question_id, box, due_at) VALUES (?, ?, ?)',
    questionId,
    item.box,
    item.dueAt,
  );
}

// --- Flags ------------------------------------------------------------------------------

export async function listFlags(): Promise<Flag[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ question_id: string; created_at: number }>(
    'SELECT question_id, created_at FROM flags ORDER BY created_at DESC',
  );
  return rows.map((r) => ({ questionId: r.question_id, createdAt: r.created_at }));
}

export async function setFlag(questionId: string, flagged: boolean): Promise<void> {
  const db = await getDb();
  if (flagged) {
    await db.runAsync(
      'INSERT OR IGNORE INTO flags (question_id, created_at) VALUES (?, ?)',
      questionId,
      Date.now(),
    );
  } else {
    await db.runAsync('DELETE FROM flags WHERE question_id = ?', questionId);
  }
}

// --- Mock exams -------------------------------------------------------------------------

export async function addExam(exam: ExamRecord): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO exams (id, started_at, finished_at, correct, total, unanswered, by_topic_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    exam.id,
    exam.startedAt,
    exam.finishedAt,
    exam.correct,
    exam.total,
    exam.unanswered,
    JSON.stringify(exam.byTopic),
  );
}

/** Newest first. */
export async function listExams(): Promise<ExamRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    started_at: number;
    finished_at: number;
    correct: number;
    total: number;
    unanswered: number;
    by_topic_json: string;
  }>('SELECT * FROM exams ORDER BY finished_at DESC');
  return rows.map((r) => ({
    id: r.id,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    correct: r.correct,
    total: r.total,
    unanswered: r.unanswered,
    byTopic: safeParse(r.by_topic_json, []),
  }));
}

// --- Key-value settings -----------------------------------------------------------------

export async function getValue<T>(key: string, fallback: T): Promise<T> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row ? safeParse(row.value, fallback) : fallback;
}

/** Stores a JSON value; `null` deletes the key. */
export async function setValue(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  if (value === null || value === undefined) {
    await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  } else {
    await db.runAsync(
      'INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)',
      key,
      JSON.stringify(value),
    );
  }
}

/** Erases study progress (answers, review boxes, flags, exams). Settings are kept. */
export async function clearProgress(progressKeys: string[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(
      'DELETE FROM attempts; DELETE FROM review; DELETE FROM flags; DELETE FROM exams;',
    );
    for (const key of progressKeys) await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  });
}

function safeParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
