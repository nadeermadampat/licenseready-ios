/**
 * Browser-preview stand-in for `attempts.ts` (same API), backed by localStorage.
 * The product is iPhone-only; this only keeps `npm run web` working without SQLite's
 * WebAssembly build and the cross-origin isolation headers it needs.
 */
import type { Attempt, NewAttempt } from './types';

const KEY = 'licenseready.attempts.v1';

function read(): Attempt[] {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Attempt[]) : [];
  } catch {
    return []; // storage blocked (private mode) or corrupt: start fresh
  }
}

function write(attempts: Attempt[]): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(attempts));
  } catch {
    // Quota or blocked storage: progress just isn't kept in this browser.
  }
}

/** Saves an answer, stamped with the current time. */
export async function addAttempt(input: NewAttempt): Promise<void> {
  write([...read(), { ...input, answeredAt: Date.now() }]);
}

/** All attempts, oldest first. */
export async function listAttempts(): Promise<Attempt[]> {
  return read().sort((a, b) => a.answeredAt - b.answeredAt);
}

export async function clearAttempts(): Promise<void> {
  write([]);
}
