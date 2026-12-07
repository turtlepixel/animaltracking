import { biomeLabel, type BiomeId } from './biomes';
import type { BiomeProgress } from './impact';
import type { Adoption } from './types';

// "Your journey" on the Ranger tab: the moments of your own time as a ranger,
// newest first. Only things with a real date go in, so rank-ups and the
// distance relics (which have no recorded date) are left out.

export interface FollowedMilestone {
  animalId: string;
  /** epoch ms */
  t: number;
  title: string;
  place: string | null;
}

export interface Moment {
  key: string;
  /** epoch ms */
  at: number;
  kind: 'met' | 'milestone' | 'badge' | 'relic';
  title: string;
  sub: string | null;
  href: string;
  biome: BiomeId | null;
}

// When two moments share a time (a badge is earned the moment you meet an
// animal), the achievement reads first.
const RANK: Record<Moment['kind'], number> = { badge: 0, relic: 1, milestone: 2, met: 3 };

export function buildMoments({
  adoptions,
  milestones,
  progress,
}: {
  adoptions: Adoption[];
  milestones: FollowedMilestone[];
  progress: BiomeProgress[];
}): Moment[] {
  const out: Moment[] = [];
  const metAt = new Map<string, number>();
  const nameOf = new Map<string, string>();

  for (const ad of adoptions) {
    const at = Date.parse(ad.adopted_at);
    if (!Number.isFinite(at)) continue;
    const name = ad.animal?.name ?? 'a new animal';
    metAt.set(ad.animal_id, at);
    nameOf.set(ad.animal_id, name);
    out.push({
      key: `met-${ad.id}`,
      at,
      kind: 'met',
      title: `You met ${name}`,
      sub: ad.animal?.species?.common_name ?? null,
      href: `/card/${ad.animal_id}`,
      biome: ad.animal?.species?.biome ?? null,
    });
  }

  // An animal's milestones count once you're following it; older track
  // history belongs on its journey screen.
  milestones.forEach((m, i) => {
    const since = metAt.get(m.animalId);
    if (since == null || m.t < since) return;
    out.push({
      key: `ms-${m.animalId}-${i}`,
      at: m.t,
      kind: 'milestone',
      title: `${nameOf.get(m.animalId)}: ${m.title}`,
      sub: m.place,
      href: `/journey/${m.animalId}`,
      biome: null,
    });
  });

  for (const p of progress) {
    for (const r of p.relics) {
      if (!r.earned || !r.earnedAt) continue;
      const at = Date.parse(r.earnedAt);
      if (!Number.isFinite(at)) continue;
      const badge = r.rule.id === `${p.biome}-beginner`;
      out.push({
        key: `relic-${r.rule.id}`,
        at,
        kind: badge ? 'badge' : 'relic',
        title: badge ? `You earned the ${biomeLabel(p.biome)} badge` : `${r.rule.title} relic`,
        sub: badge ? 'Your first relic in this habitat' : `Followed ${r.rule.target} ${biomeLabel(p.biome)} animals`,
        href: `/biome/${p.biome}`,
        biome: p.biome,
      });
    }
  }

  return out.sort((a, b) => b.at - a.at || RANK[a.kind] - RANK[b.kind] || a.key.localeCompare(b.key));
}
