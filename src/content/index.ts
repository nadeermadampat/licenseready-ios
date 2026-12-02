import txLah from '@/assets/content/tx-lah.json';

import type { ContentPack, GlossaryTerm, Question } from './types';

export type { ContentPack, GlossaryTerm, Pack, Question } from './types';

/** The bundled pack. v1.0 ships one pack (Texas Life, Accident & Health). */
export const content = txLah as ContentPack;

export const pack = content.pack;
export const questions: readonly Question[] = content.questions;
export const glossary: readonly GlossaryTerm[] = content.glossary ?? [];

export function getQuestion(id: string): Question | undefined {
  return questions.find((q) => q.id === id);
}

export function getQuestionsByTopic(topic: string): Question[] {
  return questions.filter((q) => q.topic === topic);
}

export function getDiagnosticQuestions(): Question[] {
  return questions.filter((q) => q.diagnostic);
}

/** Question count per topic, in the pack's topic order (topics with 0 questions included). */
export function getTopicCounts(): { topic: string; count: number }[] {
  return pack.topics.map((topic) => ({
    topic,
    count: questions.filter((q) => q.topic === topic).length,
  }));
}
