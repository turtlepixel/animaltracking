// The encyclopedia's data shapes and the small decisions screens make with
// them: which topics a habitat shows, a species' neighbours, the sources list
// and whether the quiz is open.
import { BIOMES, type BiomeId } from './biomes';
import type { QuizQuestion } from './quiz';
import type { Species } from './types';

/** What a fact card or quiz belongs to. */
export type Subject = { speciesId: string } | { topicId: string };

export interface LearnCard {
  id: string;
  title: string;
  body: string;
  image: string | null;
  sourceName: string;
}

export interface Topic {
  id: string;
  title: string;
  summary: string;
  /** Null for a big idea that belongs to no habitat. */
  biome: BiomeId | null;
  heroImage: string | null;
  /** An Icon.tsx name. */
  icon: string;
  /** A habitat id, 'coral' or 'gold'. */
  tone: string;
  speciesIds: string[];
  position: number;
}

export interface QuizPasses {
  species: Set<string>;
  topics: Set<string>;
}

type Row = Record<string, unknown>;
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const strOrNull = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const HABITATS = new Set<string>(BIOMES.map((b) => b.id));

export function toLearnCard(row: Row): LearnCard {
  return { id: str(row.id), title: str(row.title), body: str(row.body), image: strOrNull(row.image), sourceName: str(row.source_name) };
}

/** Every choice must be a non-blank string; otherwise none are kept, so the question is dropped rather than its answer shifting. */
function validChoices(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.every((c) => typeof c === 'string' && c.trim() !== '') ? (v as string[]) : [];
}

export function toQuizQuestion(row: Row): QuizQuestion {
  return {
    id: str(row.id),
    question: str(row.question),
    choices: validChoices(row.choices),
    answerIndex: num(row.answer_index, -1),
    hint: str(row.hint),
    explanation: str(row.explanation),
    sourceName: str(row.source_name),
  };
}

export function toTopic(row: Row): Topic {
  const biome = str(row.biome);
  return {
    id: str(row.id),
    title: str(row.title),
    summary: str(row.summary),
    biome: HABITATS.has(biome) ? (biome as BiomeId) : null,
    heroImage: strOrNull(row.hero_image),
    icon: str(row.icon, 'leaf'),
    tone: str(row.tone, 'gold'),
    speciesIds: Array.isArray(row.species_ids) ? row.species_ids.filter((s): s is string => typeof s === 'string') : [],
    position: num(row.position),
  };
}

const byPosition = (a: Topic, b: Topic) => a.position - b.position;

export function topicsForHabitat(topics: Topic[], biome: BiomeId): Topic[] {
  return topics.filter((t) => t.biome === biome).sort(byPosition);
}

export function bigIdeas(topics: Topic[]): Topic[] {
  return topics.filter((t) => t.biome === null).sort(byPosition);
}

/** Species quizzes you can take next: each species you own once, in collection order, minus ones already passed. */
export function quizzesToTry(
  owned: { species_id: string; species?: { common_name: string } | null }[],
  passed: Set<string>,
): { speciesId: string; name: string }[] {
  const seen = new Set<string>();
  const out: { speciesId: string; name: string }[] = [];
  for (const a of owned) {
    if (seen.has(a.species_id) || passed.has(a.species_id)) continue;
    seen.add(a.species_id);
    out.push({ speciesId: a.species_id, name: a.species?.common_name ?? 'Your animal' });
  }
  return out;
}

/** Other species of the same habitat, by name. */
export function neighbours(all: Species[], current: Species): Species[] {
  if (!current.biome) return [];
  return all.filter((s) => s.biome === current.biome && s.id !== current.id).sort((a, b) => a.common_name.localeCompare(b.common_name));
}

/** The distinct sources behind a page, first seen first. */
export function sourceNames(cards: LearnCard[], questions: QuizQuestion[]): string[] {
  const seen = new Set<string>();
  for (const s of [...cards.map((c) => c.sourceName), ...questions.map((q) => q.sourceName)]) {
    const name = s.trim();
    if (name) seen.add(name);
  }
  return [...seen];
}

export type QuizAccess = 'none' | 'locked' | 'open' | 'passed';

/**
 * Facts are open to everyone; a species quiz needs the keepsake, a topic quiz
 * doesn't. `null` means not known yet (still loading, or offline): show
 * nothing rather than a wrong "collect it first" or "take the quiz".
 */
export function quizAccess(o: { hasQuiz: boolean; owned: boolean | null; passed: boolean | null; needsOwnership: boolean }): QuizAccess {
  if (!o.hasQuiz || o.passed === null || (o.needsOwnership && o.owned === null)) return 'none';
  if (o.passed) return 'passed';
  if (o.needsOwnership && !o.owned) return 'locked';
  return 'open';
}
