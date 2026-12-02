/** `review` covers the Review tab's due, missed and flagged runs. */
export type AttemptMode = 'practice' | 'diagnostic' | 'exam' | 'review';

/** One answered question. Stored on the device only (no account, no sync). */
export type Attempt = {
  questionId: string;
  correct: boolean;
  mode: AttemptMode;
  /** Groups the answers from one practice, diagnostic, review or exam run. */
  sessionId: string;
  /** Unix epoch milliseconds. */
  answeredAt: number;
};

/** What callers pass in; storage stamps `answeredAt`. */
export type NewAttempt = Omit<Attempt, 'answeredAt'>;

/** Spaced-repetition state for one question (Leitner box 1–5). */
export type ReviewItem = {
  questionId: string;
  box: number;
  /** Epoch ms; the question is due once this has passed. */
  dueAt: number;
};

export type Flag = { questionId: string; createdAt: number };

export type TopicResult = { topic: string; correct: number; total: number };

/** A submitted mock exam. */
export type ExamRecord = {
  id: string;
  startedAt: number;
  finishedAt: number;
  correct: number;
  total: number;
  /** Questions left blank (counted as wrong). */
  unanswered: number;
  byTopic: TopicResult[];
};

/** A mock exam in progress, saved after every change so it survives the app closing. */
export type ExamDraft = {
  id: string;
  startedAt: number;
  minutes: number;
  questionIds: string[];
  /** Chosen choice index per question, or null if blank. */
  answers: (number | null)[];
  /** "Flag for later" marks, local to this exam. */
  marked: boolean[];
  index: number;
};
