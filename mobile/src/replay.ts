import type { Animal, JourneyMilestone, JourneyPoint } from './types';

// The journey replay: an animal's real, recorded track plays back from the
// day you collected it, one day of track per real day. Everything the app
// shows about an animal you own comes from here, so nothing beyond "today"
// (where it goes next, how far it will travel) ever reaches the screen.

export const DAY_MS = 86_400_000;
/** The shortest silence between two fixes that counts as "no signal" (never a straight line). */
export const GAP_MS = 3 * DAY_MS;

const gaps = new WeakMap<JourneyPoint[], number>();
/**
 * "No signal" for this track: stored tracks are thinned, so a fix every week
 * can be normal. A silence counts only if it is over 3 days and over three
 * times the track's usual spacing.
 */
export function silenceGap(points: JourneyPoint[]): number {
  let g = gaps.get(points);
  if (g == null) {
    const steps = points
      .slice(1)
      .map((p, i) => p.t - points[i].t)
      .sort((a, b) => a - b);
    const median = steps.length ? steps[Math.floor(steps.length / 2)] : 0;
    g = Math.max(GAP_MS, 3 * median);
    gaps.set(points, g);
  }
  return g;
}

export interface Replay {
  /** Day of the journey you're on, from 1 (the collect day). */
  day: number;
  /** Length of the whole recorded journey in days (not a spoiler: it says how long, not where). */
  totalDays: number;
  /** The recorded moment that corresponds to now. */
  trackTime: number;
  position: { lat: number; lng: number };
  /** The track so far, ending at today's position (or at the last fix before a silence). */
  path: JourneyPoint[];
  /** Distance travelled so far. */
  km: number;
  /** Inside a long silence in the record. */
  silent: boolean;
  complete: boolean;
}

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

/** Where the track is at a recorded time; points must be in time order. */
function at(points: JourneyPoint[], t: number) {
  const first = points[0];
  const last = points[points.length - 1];
  if (t <= first.t) return { i: 0, f: 0, silent: false };
  if (t >= last.t) return { i: points.length - 1, f: 0, silent: false };
  let i = 0;
  while (i < points.length - 2 && points[i + 1].t <= t) i++;
  const a = points[i];
  const b = points[i + 1];
  if (b.t - a.t > silenceGap(points)) return { i, f: 0, silent: true };
  return { i, f: (t - a.t) / (b.t - a.t), silent: false };
}

/** Whole local calendar days from `a` to `b` (both epoch ms), DST-safe. */
function calendarDaysBetween(a: number, b: number): number {
  const da = new Date(a);
  const db = new Date(b);
  return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / DAY_MS);
}

export function replayAt(points: JourneyPoint[], adoptedAt: number, now: number): Replay | null {
  if (points.length === 0) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const elapsed = Math.max(0, now - adoptedAt);
  const trackTime = Math.min(last.t, first.t + elapsed);
  const totalDays = Math.floor((last.t - first.t) / DAY_MS) + 1;
  // Days are calendar days since you collected it: the next morning is day 2.
  const day = Math.min(totalDays, calendarDaysBetween(adoptedAt, Math.max(now, adoptedAt)) + 1);

  const { i, f, silent } = at(points, trackTime);
  const a = points[i];
  const b = points[Math.min(i + 1, points.length - 1)];
  const here: JourneyPoint = f > 0 ? { t: trackTime, lat: lerp(a.lat, b.lat, f), lng: lerp(a.lng, b.lng, f), km: lerp(a.km, b.km, f) } : a;
  const path = points.slice(0, i + 1);
  if (f > 0) path.push(here);

  return {
    day,
    totalDays,
    trackTime,
    position: { lat: here.lat, lng: here.lng },
    path,
    km: here.km,
    silent,
    complete: trackTime >= last.t,
  };
}

/** When a recorded moment happens in your replay. */
export function replayDate(t: number, points: JourneyPoint[], adoptedAt: number): number {
  return points.length ? adoptedAt + (t - points[0].t) : adoptedAt;
}

/** Recorded milestones that would give the future away ("Halfway point" tells you the total distance). */
export const SPOILER_MILESTONE = /^(fastest|halfway|furthest|last recorded)/i;

/** Milestones you may see today: reached ones, minus spoilers until the journey is complete. */
export function visibleMilestones<M extends Pick<JourneyMilestone, 't' | 'title'>>(milestones: M[], replay: Replay): M[] {
  if (replay.complete) return milestones;
  return milestones.filter((m) => m.t <= replay.trackTime && !SPOILER_MILESTONE.test(m.title));
}

export type ReplayBadgeId = 'week' | 'km100' | 'km1000' | 'complete';

export interface ReplayBadge {
  id: ReplayBadgeId;
  title: string;
  /** When it is (or will be) reached in your replay. */
  due: number;
  /** When it was reached, or null if not yet. */
  at: number | null;
}

/** The recorded time at which the track first reaches `km`, or null if it never does. */
function timeAtKm(points: JourneyPoint[], km: number): number | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (b.km >= km) return b.km === a.km ? b.t : a.t + ((km - a.km) / (b.km - a.km)) * (b.t - a.t);
  }
  return null;
}

/** Badges earned by following one animal; only ones the recorded journey can actually reach. */
export function replayBadges(points: JourneyPoint[], adoptedAt: number, now: number): ReplayBadge[] {
  if (points.length === 0) return [];
  const first = points[0].t;
  const last = points[points.length - 1].t;
  const due: { id: ReplayBadgeId; title: string; t: number | null }[] = [
    { id: 'week', title: 'First week together', t: first + 7 * DAY_MS <= last ? first + 7 * DAY_MS : null },
    { id: 'km100', title: '100 km together', t: timeAtKm(points, 100) },
    { id: 'km1000', title: '1,000 km together', t: timeAtKm(points, 1000) },
    { id: 'complete', title: 'Journey complete', t: last },
  ];
  return due
    .filter((d): d is { id: ReplayBadgeId; title: string; t: number } => d.t != null)
    .map((d) => {
      const when = adoptedAt + (d.t - first);
      return { id: d.id, title: d.title, due: when, at: when <= now ? when : null };
    });
}

/** Journey badges already earned by the given animals, newest first (e.g. for one habitat's page). */
export function earnedJourneyBadges(
  animals: { animalId: string; name: string; points: JourneyPoint[]; adoptedAt: number }[],
  now: number,
): { key: string; animalId: string; name: string; title: string; at: number }[] {
  const out: { key: string; animalId: string; name: string; title: string; at: number }[] = [];
  for (const a of animals) {
    for (const b of replayBadges(a.points, a.adoptedAt, now)) {
      if (b.at != null) out.push({ key: `${a.animalId}:${b.id}`, animalId: a.animalId, name: a.name, title: b.title, at: b.at });
    }
  }
  return out.sort((x, y) => y.at - x.at);
}

/** An owned animal's card numbers: distance and days so far instead of the whole record. */
export function withReplayStats<A extends Pick<Animal, 'total_km' | 'total_days'>>(animal: A, replay: Replay | null): A {
  // Not known yet (still loading, or the track failed): a fresh start, never the whole record.
  if (!replay) return { ...animal, total_km: 0, total_days: 1 };
  return { ...animal, total_km: Math.round(replay.km), total_days: replay.day };
}
