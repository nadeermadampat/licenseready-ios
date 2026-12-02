import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { API_BASE } from '@/constants/links';
import { pack } from '@/content';
import { getAppSettings } from '@/state/app-settings';
import { getValue, setValue } from '@/storage/progress';

/**
 * "Report a question" → POST /api/report (contract: hub repo backend/PLAN.md).
 * Reports are queued on the device and sent when the network allows, so reporting works
 * offline. Only the fields in the contract are sent; no personal data.
 */
export const REPORT_REASONS = [
  { value: 'wrong_answer', label: 'The marked answer is wrong' },
  { value: 'unclear', label: 'The question is unclear' },
  { value: 'typo', label: 'Typo or grammar' },
  { value: 'outdated', label: 'Out of date (law or figures changed)' },
  { value: 'other', label: 'Something else' },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]['value'];
export const NOTE_MAX = 500;

type QueuedReport = {
  install_id: string;
  pack_id: string;
  pack_version: string;
  question_id: string;
  reason: ReportReason;
  note?: string;
  app_version: string;
  platform: 'ios' | 'web';
};

const QUEUE_KEY = 'reportQueue';
const QUEUE_MAX = 50;
let flushing: Promise<number> | null = null;

export async function queuedReportCount(): Promise<number> {
  return (await getValue<QueuedReport[]>(QUEUE_KEY, [])).length;
}

/** Queues a report and tries to send everything queued. Resolves true once it's sent. */
export async function submitReport(
  questionId: string,
  reason: ReportReason,
  note: string,
): Promise<boolean> {
  const report: QueuedReport = {
    install_id: getAppSettings().installId,
    pack_id: pack.id,
    pack_version: pack.version,
    question_id: questionId,
    reason,
    app_version: Constants.expoConfig?.version ?? '1.0.0',
    platform: Platform.OS === 'web' ? 'web' : 'ios',
  };
  const trimmed = note.trim().slice(0, NOTE_MAX);
  if (trimmed) report.note = trimmed;
  const queue = await getValue<QueuedReport[]>(QUEUE_KEY, []);
  await setValue(QUEUE_KEY, [...queue, report].slice(-QUEUE_MAX));
  // The new report is last in the queue and sending stops at the first failure,
  // so it went out only if nothing is left.
  return (await flushReports()) === 0;
}

/**
 * Sends queued reports in order. Keeps a report on network errors, 429 (daily limit) and 5xx;
 * drops it on success and on 400 (it would never be accepted). Returns how many remain.
 */
export function flushReports(): Promise<number> {
  flushing ??= (async () => {
    try {
      const queue = await getValue<QueuedReport[]>(QUEUE_KEY, []);
      const remaining: QueuedReport[] = [];
      let stop = false;
      for (const report of queue) {
        if (stop) {
          remaining.push(report);
          continue;
        }
        const outcome = await send(report);
        if (outcome === 'retry') {
          remaining.push(report);
          stop = true; // offline or limited: try the rest later
        }
      }
      await setValue(QUEUE_KEY, remaining);
      return remaining.length;
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

async function send(report: QueuedReport): Promise<'done' | 'retry'> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(`${API_BASE}/api/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (res.ok || res.status === 400) return 'done';
    return 'retry';
  } catch {
    return 'retry';
  }
}
