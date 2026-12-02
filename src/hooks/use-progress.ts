import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listAttempts } from '@/storage/attempts';
import { getValue, listExams, listFlags, listReview } from '@/storage/progress';
import type { Attempt, ExamDraft, ExamRecord, Flag, ReviewItem } from '@/storage/types';

export const EXAM_DRAFT_KEY = 'examDraft';

export type Progress = {
  attempts: Attempt[];
  review: ReviewItem[];
  flags: Flag[];
  exams: ExamRecord[];
  examDraft: ExamDraft | null;
};

const EMPTY: Progress = { attempts: [], review: [], flags: [], exams: [], examDraft: null };

/** Everything the tabs show, reloaded each time a screen gains focus (e.g. after a session). */
export function useProgress() {
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(() => {
    let active = true;
    Promise.all([
      listAttempts(),
      listReview(),
      listFlags(),
      listExams(),
      getValue<ExamDraft | null>(EXAM_DRAFT_KEY, null),
    ])
      .then(([attempts, review, flags, exams, examDraft]) => {
        if (active) setProgress({ attempts, review, flags, exams, examDraft });
      })
      .catch((error) => console.warn('Could not load progress', error))
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(reload);

  return { ...progress, loaded, reload };
}
