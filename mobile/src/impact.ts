import { BIOMES, biomeLabel, type BiomeId } from './biomes';
import { FREE_SKIN_IDS } from './mapSkins';
import type { MapSkinId } from './prefs';
import { formatDistance, type Units } from './units';
import type { Adoption, Species } from './types';

// Impact: per-biome relics (collectible badges) earned by following animals.
// Six relics per biome raise its level; caretaker relics (one per species) are
// collectibles that don't count toward the level.

export interface RelicRule {
  id: string;
  biome: BiomeId;
  title: string;
  kind: 'animals' | 'km' | 'species';
  target: number;
  speciesId?: string;
}

export interface RelicProgress {
  rule: RelicRule;
  current: number;
  earned: boolean;
  earnedAt: string | null;
}

export interface BiomeProgress {
  biome: BiomeId;
  speciesTotal: number;
  speciesCollected: number;
  animalsCollected: number;
  km: number;
  relics: RelicProgress[];
  caretakers: RelicProgress[];
  relicsEarned: number;
  level: number;
  /** 0..1 toward the closest unearned relic; 1 at max level. */
  nextLevelProgress: number;
}

const MAX_LEVEL = 6;

function biomeRules(biome: BiomeId): RelicRule[] {
  const label = biomeLabel(biome);
  return [
    { id: `${biome}-beginner`, biome, title: `${label} Beginner`, kind: 'animals', target: 1 },
    { id: `${biome}-explorer`, biome, title: `${label} Explorer`, kind: 'animals', target: 3 },
    { id: `${biome}-master`, biome, title: `${label} Master`, kind: 'animals', target: 5 },
    { id: `${biome}-tracker-1`, biome, title: `${label} Tracker I`, kind: 'km', target: 1_000 },
    { id: `${biome}-tracker-2`, biome, title: `${label} Tracker II`, kind: 'km', target: 10_000 },
    { id: `${biome}-tracker-3`, biome, title: `${label} Tracker III`, kind: 'km', target: 50_000 },
  ];
}

/**
 * `kmByAnimal` holds the distance each of your animals has travelled so far in
 * its replay (see replay.ts); without an entry the whole recorded distance counts.
 */
export function computeBiomeProgress(adoptions: Adoption[], species: Species[], kmByAnimal?: Map<string, number>): BiomeProgress[] {
  const biomeOf = new Map(species.map((s) => [s.id, s.biome ?? null]));

  return BIOMES.map(({ id: biome }) => {
    const biomeSpecies = species.filter((s) => s.biome === biome);
    const mine = adoptions
      .map((ad) => ({ ad, speciesId: ad.animal?.species?.id ?? ad.animal?.species_id ?? null }))
      .filter(({ speciesId }) => speciesId != null && biomeOf.get(speciesId) === biome)
      .sort((a, b) => Date.parse(a.ad.adopted_at) - Date.parse(b.ad.adopted_at));

    const km = mine.reduce((sum, { ad }) => sum + (kmByAnimal ? (kmByAnimal.get(ad.animal_id) ?? 0) : Number(ad.animal?.total_km) || 0), 0);

    const relics = biomeRules(biome).map<RelicProgress>((rule) => {
      const current = rule.kind === 'km' ? km : mine.length;
      const earned = current >= rule.target;
      const earnedAt = earned && rule.kind === 'animals' ? mine[rule.target - 1].ad.adopted_at : null;
      return { rule, current, earned, earnedAt };
    });

    const caretakers = biomeSpecies.map<RelicProgress>((s) => {
      const first = mine.find(({ speciesId }) => speciesId === s.id);
      return {
        rule: { id: `${biome}-caretaker-${s.id}`, biome, title: `${s.common_name} Caretaker`, kind: 'species', target: 1, speciesId: s.id },
        current: first ? 1 : 0,
        earned: !!first,
        earnedAt: first?.ad.adopted_at ?? null,
      };
    });

    const relicsEarned = relics.filter((r) => r.earned).length;
    const level = Math.min(MAX_LEVEL, 1 + relicsEarned);
    const unearned = relics.filter((r) => !r.earned);
    const nextLevelProgress = level >= MAX_LEVEL ? 1 : unearned.reduce((best, r) => Math.max(best, Math.min(1, r.current / r.rule.target)), 0);

    return {
      biome,
      speciesTotal: biomeSpecies.length,
      speciesCollected: new Set(mine.map(({ speciesId }) => speciesId)).size,
      animalsCollected: mine.length,
      km,
      relics,
      caretakers,
      relicsEarned,
      level,
      nextLevelProgress,
    };
  });
}

/** Free skins always; a biome's premium skin from level 2. */
export function unlockedSkins(progress: BiomeProgress[]): MapSkinId[] {
  return [...FREE_SKIN_IDS, ...progress.filter((p) => p.level >= 2).map((p) => p.biome)];
}

export function relicRuleText(rule: RelicRule, units: Units): string {
  const label = biomeLabel(rule.biome);
  switch (rule.kind) {
    case 'animals':
      return `Follow ${rule.target} ${label} animal${rule.target === 1 ? '' : 's'}`;
    case 'km':
      return `${label} animals travel ${formatDistance(rule.target, units)}`;
    case 'species':
      return `Follow 1 ${rule.title.replace(/ Caretaker$/, '')}`;
  }
}
