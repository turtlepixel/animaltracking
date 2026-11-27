import type { JourneyMilestone, JourneyPoint } from './types';

/** A numbered stop on the journey: a recorded milestone, placed on the track. */
export interface Stop {
  /** 1 for the earliest stop; matches the number on the map pin. */
  n: number;
  t: number;
  day: number;
  title: string;
  place: string | null;
  description: string | null;
  imageUrl: string | null;
  credit: string | null;
  /** Where it happened: the track point nearest in time (null without a track). */
  lng: number | null;
  lat: number | null;
  /** Distance travelled since the previous stop, in km (null for the first). */
  kmFromPrev: number | null;
  /** Whole days since the previous stop (null for the first). */
  daysFromPrev: number | null;
}

const DAY_MS = 86_400_000;

/** Track point closest in time to `t`; milestones store a timestamp, not a position. */
export function nearestByTime(points: JourneyPoint[], t: number): JourneyPoint | null {
  let best: JourneyPoint | null = null;
  let bestDiff = Infinity;
  for (const p of points) {
    const d = Math.abs(p.t - t);
    if (d < bestDiff) {
      best = p;
      bestDiff = d;
    }
  }
  return best;
}

/**
 * The journey's milestones as stops numbered 1..N in time order, each anchored
 * to the track, with the distance and time since the stop before it. Distances
 * use the track's running km, so they match the total shown elsewhere.
 */
export function buildStops(points: JourneyPoint[], milestones: JourneyMilestone[]): Stop[] {
  const sorted = [...milestones].sort((a, b) => a.t - b.t);
  const out: Stop[] = [];
  let prev: { t: number; km: number } | null = null;
  sorted.forEach((m, i) => {
    const p = nearestByTime(points, m.t);
    const km = p ? p.km : m.km;
    out.push({
      n: i + 1,
      t: m.t,
      day: m.day,
      title: m.title,
      place: m.place,
      description: m.description,
      imageUrl: m.image_url ?? null,
      credit: m.credit ?? null,
      lng: p ? p.lng : null,
      lat: p ? p.lat : null,
      kmFromPrev: prev ? Math.max(0, km - prev.km) : null,
      daysFromPrev: prev ? Math.max(0, Math.round((m.t - prev.t) / DAY_MS)) : null,
    });
    prev = { t: m.t, km };
  });
  return out;
}
