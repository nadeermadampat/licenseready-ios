/**
 * Browser-preview stand-in for `progress.ts` (same API), backed by localStorage.
 * See `attempts.web.ts` for why the preview doesn't use SQLite.
 */
import { clearAttempts } from './attempts';
import type { ExamRecord, Flag, ReviewItem } from './types';

const PREFIX = 'licenseready.';
const REVIEW = 'review.v1';
const FLAGS = 'flags.v1';
const EXAMS = 'exams.v1';
const KV = 'kv.';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback; // blocked or corrupt storage
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) globalThis.localStorage?.removeItem(PREFIX + key);
    else globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota or blocked storage: progress just isn't kept in this browser.
  }
}

export async function listReview(): Promise<ReviewItem[]> {
  return read<ReviewItem[]>(REVIEW, []).sort((a, b) => a.dueAt - b.dueAt);
}

export async function saveReview(questionId: string, item: ReviewItem | null): Promise<void> {
  const rest = read<ReviewItem[]>(REVIEW, []).filter((r) => r.questionId !== questionId);
  write(REVIEW, item ? [...rest, item] : rest);
}

export async function listFlags(): Promise<Flag[]> {
  return read<Flag[]>(FLAGS, []).sort((a, b) => b.createdAt - a.createdAt);
}

export async function setFlag(questionId: string, flagged: boolean): Promise<void> {
  const flags = read<Flag[]>(FLAGS, []);
  const has = flags.some((f) => f.questionId === questionId);
  if (flagged && !has) write(FLAGS, [...flags, { questionId, createdAt: Date.now() }]);
  if (!flagged && has)
    write(
      FLAGS,
      flags.filter((f) => f.questionId !== questionId),
    );
}

export async function addExam(exam: ExamRecord): Promise<void> {
  write(EXAMS, [...read<ExamRecord[]>(EXAMS, []).filter((e) => e.id !== exam.id), exam]);
}

export async function listExams(): Promise<ExamRecord[]> {
  return read<ExamRecord[]>(EXAMS, []).sort((a, b) => b.finishedAt - a.finishedAt);
}

export async function getValue<T>(key: string, fallback: T): Promise<T> {
  return read<T>(KV + key, fallback);
}

export async function setValue(key: string, value: unknown): Promise<void> {
  write(KV + key, value);
}

export async function clearProgress(progressKeys: string[]): Promise<void> {
  await clearAttempts();
  write(REVIEW, null);
  write(FLAGS, null);
  write(EXAMS, null);
  for (const key of progressKeys) write(KV + key, null);
}
