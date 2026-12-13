import { haversineKm } from './guess';
import { DAY_MS, replayAt } from './replay';
import type { JourneyPoint } from './types';

// Head to head: cards battle with real numbers measured from their tags.
// Every stat is taken "up to" a moment, so an owned card plays at its replay
// day (nothing past today) and a wild card at the same day of its own journey.

export interface CardStats {
  /** km along the track */
  km: number;
  /** straight-line km from where it was tagged, at its furthest */
  farKm: number;
  /** the most km in one day (days next to a silence don't count) */
  bestDayKm: number;
}

export type StatId = keyof CardStats;

export const STATS: { id: StatId; label: string }[] = [
  { id: 'km', label: 'Distance so far' },
  { id: 'farKm', label: 'Furthest from start' },
  { id: 'bestDayKm', label: 'Best day' },
];

const ZERO: CardStats = { km: 0, farKm: 0, bestDayKm: 0 };

/** Stats from the first fix up to recorded time `uptoT`, in whole km. */
export function cardStats(points: JourneyPoint[], uptoT: number): CardStats {
  if (points.length === 0) return ZERO;
  const t0 = points[0].t;
  const at = (t: number) => replayAt(points, t0, t)!;
  const now = at(uptoT);
  let far = 0;
  for (const p of [...now.path, now.position]) far = Math.max(far, haversineKm(points[0], p));
  let best = 0;
  const days = Math.floor((Math.min(uptoT, points[points.length - 1].t) - t0) / DAY_MS);
  let prev = at(t0);
  for (let d = 1; d <= days; d++) {
    const next = at(t0 + d * DAY_MS);
    if (!prev.silent && !next.silent) best = Math.max(best, next.km - prev.km);
    prev = next;
  }
  return { km: Math.round(now.km), farKm: Math.round(far), bestDayKm: Math.round(best) };
}

/** Your card's stat against the wild card's, in the whole kilometres shown. */
export function compareStat(stat: StatId, mine: CardStats, wild: CardStats): 'win' | 'lose' | 'draw' {
  const a = Math.round(mine[stat]);
  const b = Math.round(wild[stat]);
  return a > b ? 'win' : a < b ? 'lose' : 'draw';
}

function shuffled<T>(xs: T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Up to `max` rounds: each of your cards once, against wild cards (reused only when there are too few). */
export function dealRounds(mine: string[], wild: string[], rand: () => number = Math.random, max = 5): { mine: string; wild: string }[] {
  if (mine.length === 0 || wild.length === 0) return [];
  const m = shuffled(mine, rand).slice(0, max);
  const w = shuffled(wild, rand);
  return m.map((id, i) => ({ mine: id, wild: w[i % w.length] }));
}
