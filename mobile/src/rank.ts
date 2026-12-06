import type { IconName } from './components/Icon';

// Ranger rank: one title for your whole collection, earned with the habitat
// relics (six per habitat, 24 in all; see impact.ts). Caretaker relics don't
// count, so the rank rewards following animals and watching them travel.

export interface Rank {
  title: string;
  /** Relics needed to reach this rank. */
  relics: number;
  icon: IconName;
}

export const RANKS: readonly Rank[] = [
  { title: 'Junior Ranger', relics: 0, icon: 'compass' },
  { title: 'Trail Ranger', relics: 3, icon: 'route' },
  { title: 'Field Ranger', relics: 8, icon: 'pine' },
  { title: 'Senior Ranger', relics: 14, icon: 'starFill' },
  { title: 'Chief Ranger', relics: 20, icon: 'crown' },
];

export interface RankProgress {
  rank: Rank;
  /** 0 for the first rank. */
  index: number;
  next: Rank | null;
  /** Relics still needed for the next rank (0 at the top rank). */
  toNext: number;
  /** 0..1 from this rank to the next; 1 at the top rank. */
  progress: number;
}

export function rangerRank(relicsEarned: number): RankProgress {
  const relics = Math.max(0, Math.floor(relicsEarned));
  let index = 0;
  RANKS.forEach((r, i) => {
    if (relics >= r.relics) index = i;
  });
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  if (!next) return { rank, index, next, toNext: 0, progress: 1 };
  return { rank, index, next, toNext: next.relics - relics, progress: (relics - rank.relics) / (next.relics - rank.relics) };
}
