/**
 * Shape of the generated content pack at `assets/content/<pack>.json`.
 * Produced by `content/scripts/build.mjs` (reviewer-only fields are stripped).
 * Edit questions only in `content/packs/`, never the generated JSON.
 */

/** One section of the official exam content outline (see content/packs/<pack>/BLUEPRINT.md). */
export type BlueprintSection = {
  /** Question id prefix, e.g. "LTY". */
  code: string;
  /** Same string as `Question.topic`. */
  topic: string;
  part: 'general' | 'texas';
  /** Outline section, e.g. "G-I" or "TX-II". */
  section: string;
  /** Scored items on the real exam. */
  scoredItems: number;
};

export type Pack = {
  id: string;
  title: string;
  state: string;
  line: string;
  version: string;
  status: string;
  passMark: number;
  iapProductId: string;
  /** Topic names in outline order. */
  topics: string[];
  blueprint: BlueprintSection[];
  exam: {
    source: string;
    onScreen: number;
    scored: number;
    pretest: number;
    minutes: number;
    generalScored: number;
    texasScored: number;
    passing: string;
  };
  mockExam: { questions: number; minutes: number; passPercent: number };
  /** True while any shipped question is still pending licensed-expert review. */
  earlyAccess: boolean;
  /** Number of shipped questions approved by the licensed reviewer. */
  reviewedCount: number;
};

export type Question = {
  id: string;
  topic: string;
  /** Question stem. */
  q: string;
  /** Always exactly four choices (enforced by build.mjs). */
  choices: string[];
  /** Index (0–3) of the correct choice. */
  answer: number;
  explain: string;
  /** Part of the free 25-question diagnostic. */
  diagnostic?: boolean;
};

/** A key term for the glossary screen. `topic` is a blueprint code, e.g. "TXC". */
export type GlossaryTerm = { id: string; term: string; definition: string; topic: string };

export type ContentPack = {
  pack: Pack;
  questions: Question[];
  /** Missing in packs built before the glossary existed. */
  glossary?: GlossaryTerm[];
};
