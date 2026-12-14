import { biomeLabel, type BiomeId } from './biomes';
import type { BiomeProgress } from './impact';
import { replayBadges, replayDate, visibleMilestones } from './replay';
import type { Adoption } from './types';
import type { ReplayInfo } from './useReplays';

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
  games = [],
}: {
  adoptions: Adoption[];
  milestones: FollowedMilestone[];
  progress: BiomeProgress[];
  /** "Where next?" badges (from guessBadges); unearned ones have no date and are skipped. */
  games?: { id: string; title: string; at: number | null }[];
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

  for (const g of games) {
    if (g.at == null) continue;
    out.push({
      key: `game-${g.id}`,
      at: g.at,
      kind: 'badge',
      title: `You earned "${g.title}"`,
      sub: 'Where next?',
      href: '/cards?view=play',
      biome: null,
    });
  }

  return out.sort((a, b) => b.at - a.at || RANK[a.kind] - RANK[b.kind] || a.key.localeCompare(b.key));
}

/**
 * Milestones of animals you follow, as your replay sees them: each moves to the
 * day it happens in your replay, unreached ones and spoilers (until the journey
 * is complete) are left out, and the replay's own badges are added. Animals
 * without a replay pass through unchanged.
 */
export function replayMoments(milestones: FollowedMilestone[], replays: Map<string, ReplayInfo>): FollowedMilestone[] {
  const out: FollowedMilestone[] = [];
  for (const m of milestones) {
    const info = replays.get(m.animalId);
    if (!info) {
      out.push(m);
      continue;
    }
    if (visibleMilestones([m], info.replay).length === 0) continue;
    out.push({ ...m, t: replayDate(m.t, info.journey.points, info.adoptedAt) });
  }
  const badges: FollowedMilestone[] = [];
  for (const info of replays.values()) {
    for (const b of replayBadges(info.journey.points, info.adoptedAt, info.adoptedAt + (info.replay.trackTime - info.journey.points[0].t))) {
      if (b.at != null) badges.push({ animalId: info.animalId, t: b.at, title: b.title, place: null });
    }
  }
  return [...out, ...badges.sort((a, b) => a.t - b.t)];
}
