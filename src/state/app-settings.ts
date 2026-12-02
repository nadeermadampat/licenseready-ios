import { useSyncExternalStore } from 'react';

import { getValue, setValue } from '@/storage/progress';

/**
 * Small app-wide settings, loaded once at startup and kept in the on-device key-value table.
 * A tiny external store (no Zustand needed at this size); components read it with
 * `useAppSettings()` and re-render when it changes.
 */
export type AppSettings = {
  loaded: boolean;
  onboarded: boolean;
  /** Planned exam day as local `YYYY-MM-DD`, or null if not scheduled. */
  examDate: string | null;
  /** Development-only stand-in for the purchase (see src/purchases). */
  devUnlocked: boolean;
  /** Random per-install id sent with question reports (no personal data). */
  installId: string;
};

const KEYS = {
  onboarded: 'onboarded',
  examDate: 'examDate',
  devUnlocked: 'devUnlocked',
  installId: 'installId',
} as const;

let state: AppSettings = {
  loaded: false,
  onboarded: false,
  examDate: null,
  devUnlocked: false,
  installId: '',
};
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function emit(next: Partial<AppSettings>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function newInstallId(): string {
  // Not security-sensitive: only groups one install's reports for rate limiting.
  const hex = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-${hex()}-${hex()}-${hex()}${hex()}${hex()}`;
}

/** Loads settings from storage once; safe to call repeatedly. */
export function loadAppSettings(): Promise<void> {
  loading ??= (async () => {
    try {
      const [onboarded, examDate, devUnlocked, storedId] = await Promise.all([
        getValue<boolean>(KEYS.onboarded, false),
        getValue<string | null>(KEYS.examDate, null),
        getValue<boolean>(KEYS.devUnlocked, false),
        getValue<string>(KEYS.installId, ''),
      ]);
      let installId = storedId;
      if (!installId) {
        installId = newInstallId();
        await setValue(KEYS.installId, installId);
      }
      emit({ loaded: true, onboarded, examDate, devUnlocked, installId });
    } catch (error) {
      console.warn('Could not load settings', error);
      emit({ loaded: true, installId: state.installId || newInstallId() });
    }
  })();
  return loading;
}

function persist<K extends keyof typeof KEYS>(key: K, value: AppSettings[K]) {
  emit({ [key]: value } as Partial<AppSettings>);
  setValue(KEYS[key], value).catch((error) => console.warn(`Could not save ${key}`, error));
}

export const setOnboarded = (value: boolean) => persist('onboarded', value);
export const setExamDate = (value: string | null) => persist('examDate', value);
export const setDevUnlocked = (value: boolean) => persist('devUnlocked', value);

export function getAppSettings(): AppSettings {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribe, getAppSettings, getAppSettings);
}

// --- Exam date helpers ------------------------------------------------------------------

/** `YYYY-MM-DD` for a local date. */
export function toDateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from today until the exam date (0 = today, negative = past). */
export function daysUntil(key: string, now: number): number {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((fromDateKey(key).getTime() - today.getTime()) / 86_400_000);
}
