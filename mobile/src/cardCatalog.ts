import { withReplayStats, type Replay } from './replay';
import { BIOMES, type BiomeId } from './biomes';
import type { Rarity } from './rarity';
import type { Adoption, Animal, SpeciesCategory } from './types';

// The card collection: every animal you can collect is one numbered card,
// grouped into habitat sets. Owned cards show the animal; the rest are locked
// slots to collect.

export type CardSetId = BiomeId | 'other';

export interface CardEntry {
  animal: Animal;
  /** 1..total, in catalog order. */
  no: number;
  total: number;
  set: CardSetId;
  owned: boolean;
  adoptionId: string | null;
  /** When you collected it (ISO), or null for cards still to find. */
  adoptedAt: string | null;
  /** Painted art for the card front, or null for the habitat-scene fallback. */
  art: string | null;
}

export interface CardSet {
  id: CardSetId;
  cards: CardEntry[];
  owned: number;
  total: number;
  complete: boolean;
}

export interface Catalog {
  sets: CardSet[];
  byId: Map<string, CardEntry>;
  owned: number;
  total: number;
}

const RARITY_ORDER: Record<Rarity, number> = { common: 0, rare: 1, legendary: 2 };
const SET_ORDER: CardSetId[] = [...BIOMES.map((b) => b.id), 'other'];

/**
 * Builds the numbered catalog. `paintings` maps species id → painted banner
 * (from the shop products), used when the species has no card painting yet.
 * Animals retired from new claims are left out, except ones you own.
 */
/** `replays`: today's replay per owned animal, so owned cards show distance and days so far. */
export function buildCatalog(animals: Animal[], adoptions: Adoption[], paintings: Map<string, string>, replays?: Map<string, Replay>): Catalog {
  const ownedBy = new Map<string, Adoption>();
  const pool = new Map<string, Animal>();
  for (const a of animals) if (a.is_assignable !== false) pool.set(a.id, a);
  for (const ad of adoptions) {
    ownedBy.set(ad.animal_id, ad);
    if (!pool.has(ad.animal_id)) {
      const a = ad.animal ?? animals.find((x) => x.id === ad.animal_id);
      if (a) pool.set(a.id, a);
    }
  }

  const setOf = (a: Animal): CardSetId => a.species?.biome ?? 'other';
  const sorted = [...pool.values()].sort(
    (a, b) =>
      SET_ORDER.indexOf(setOf(a)) - SET_ORDER.indexOf(setOf(b)) ||
      (a.species?.common_name ?? '').localeCompare(b.species?.common_name ?? '') ||
      RARITY_ORDER[a.rarity ?? 'common'] - RARITY_ORDER[b.rarity ?? 'common'] ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );

  const total = sorted.length;
  const byId = new Map<string, CardEntry>();
  const entries = sorted.map((animal, i) => {
    const owned = ownedBy.has(animal.id);
    const entry: CardEntry = {
      animal: owned ? withReplayStats(animal, replays?.get(animal.id) ?? null) : animal,
      no: i + 1,
      total,
      set: setOf(animal),
      owned,
      adoptionId: ownedBy.get(animal.id)?.id ?? null,
      adoptedAt: ownedBy.get(animal.id)?.adopted_at ?? null,
      art: animal.species?.card_painting ?? paintings.get(animal.species_id) ?? null,
    };
    byId.set(animal.id, entry);
    return entry;
  });

  const sets = SET_ORDER.map((id) => {
    const cards = entries.filter((e) => e.set === id);
    const owned = cards.filter((e) => e.owned).length;
    return { id, cards, owned, total: cards.length, complete: cards.length > 0 && owned === cards.length };
  }).filter((s) => s.total > 0);

  return { sets, byId, owned: entries.filter((e) => e.owned).length, total };
}

/** "012/32": zero-padded to at least three digits, like a collector number. */
export function formatCardNo(no: number, total: number): string {
  const width = Math.max(3, String(total).length);
  return `${String(no).padStart(width, '0')}/${total}`;
}

/** Many tracks are historical, so only an explicitly active tag counts as live. */
export function liveStatus(a: Pick<Animal, 'status'>): 'active' | 'quiet' {
  return a.status === 'active' ? 'active' : 'quiet';
}

/** The card's text-box line: the story's first sentence, else a species fun fact. */
export function cardLine(a: Pick<Animal, 'story' | 'species'>): string | null {
  const story = a.story?.trim();
  if (story) return story.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? story;
  return a.species?.fun_facts?.[0]?.trim() || null;
}

/** One species within a habitat set: what it looks like and how many you've met. */
export interface SetSpecies {
  speciesId: string;
  name: string;
  category: SpeciesCategory;
  /** Card painting or species photo; null falls back to the silhouette. */
  art: string | null;
  owned: number;
  total: number;
  /** The first animal of this species still to collect, or null when you have them all. */
  firstMissingId: string | null;
}

/** The species in a set, the ones you've collected from first, then by name. */
export function speciesInSet(set: CardSet): SetSpecies[] {
  const bySpecies = new Map<string, SetSpecies>();
  for (const { animal, art, owned } of set.cards) {
    let s = bySpecies.get(animal.species_id);
    if (!s) {
      s = {
        speciesId: animal.species_id,
        name: animal.species?.common_name ?? 'Wild animal',
        category: animal.species?.category ?? 'land',
        art: art ?? animal.species?.hero_image ?? null,
        owned: 0,
        total: 0,
        firstMissingId: null,
      };
      bySpecies.set(animal.species_id, s);
    }
    s.total += 1;
    if (owned) s.owned += 1;
    else s.firstMissingId ??= animal.id;
  }
  return [...bySpecies.values()].sort((a, b) => Number(b.owned > 0) - Number(a.owned > 0) || a.name.localeCompare(b.name));
}

/**
 * What to collect next: the unfinished set you're closest to completing (ties
 * go to habitat order), and a species in it you haven't met, else one with cards left.
 * Null when there is nothing left to collect.
 */
export function nextToCollect(catalog: Catalog): { set: CardSet; species: SetSpecies } | null {
  let best: CardSet | null = null;
  for (const set of catalog.sets) {
    if (set.complete || set.total === 0) continue;
    if (!best || set.owned / set.total > best.owned / best.total) best = set;
  }
  if (!best) return null;
  const open = speciesInSet(best).filter((s) => s.firstMissingId);
  const species = open.find((s) => s.owned === 0) ?? open[0];
  return species ? { set: best, species } : null;
}

/** Your first animal of a species, in catalog order, or null when you own none. */
export function firstOwnedOf(catalog: Catalog, speciesId: string): CardEntry | null {
  for (const set of catalog.sets) for (const e of set.cards) if (e.owned && e.animal.species_id === speciesId) return e;
  return null;
}
