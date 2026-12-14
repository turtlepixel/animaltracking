import { DAY_MS, replayAt, silenceGap } from './replay';
import type { JourneyPoint } from './types';

// "Where next?": guess where a real animal is a week later. Scoring compares
// how far off you were with how far the animal really moved, so a slow
// tortoise and a fast whale are equally fair.

export interface LatLng {
  lat: number;
  lng: number;
}

const R = 6371;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Below this, a move counts as this far, so tiny moves don't make scoring impossible. */
const MIN_MOVE_KM = 20;

export function starsFor(start: LatLng, actual: LatLng, guess: LatLng): { stars: 0 | 1 | 2 | 3; offKm: number; movedKm: number } {
  const movedKm = haversineKm(start, actual);
  const offKm = haversineKm(guess, actual);
  const ratio = offKm / Math.max(movedKm, MIN_MOVE_KM);
  const stars = ratio <= 0.25 ? 3 : ratio <= 0.6 ? 2 : ratio <= 1.2 ? 1 : 0;
  return { stars, offKm, movedKm };
}

/** Where the track is at a recorded time, and the path up to it. */
function upTo(points: JourneyPoint[], t: number) {
  return replayAt(points, points[0].t, t)!;
}

const SHOWN = 14 * DAY_MS;
const AHEAD = 7 * DAY_MS;

function noSilence(points: JourneyPoint[], from: number, to: number): boolean {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (b.t > from && a.t < to && b.t - a.t > silenceGap(points)) return false;
  }
  return true;
}

export interface Round {
  /** The two weeks shown before the question. */
  shown: JourneyPoint[];
  /** Where it was when you guess. */
  start: JourneyPoint;
  /** Where it really was a week later. */
  answer: LatLng;
  /** The real week, from start to answer. */
  week: JourneyPoint[];
}

/** A random moment with two clear weeks before it and one clear week after, or null if the track has none. */
export function pickRound(points: JourneyPoint[], rand: () => number = Math.random): Round | null {
  if (points.length < 2) return null;
  const first = points[0].t;
  const last = points[points.length - 1].t;
  const starts = points.filter((p) => p.t - first >= SHOWN && p.t + AHEAD <= last && noSilence(points, p.t - SHOWN, p.t + AHEAD));
  if (starts.length === 0) return null;
  const start = starts[Math.min(starts.length - 1, Math.floor(rand() * starts.length))];
  const end = upTo(points, start.t + AHEAD);
  return {
    shown: points.filter((p) => p.t >= start.t - SHOWN && p.t <= start.t),
    start,
    answer: end.position,
    week: end.path.filter((p) => p.t >= start.t),
  };
}

export interface Prediction {
  animalId: string;
  guess: LatLng;
  /** Recorded time of the animal's position when you guessed. */
  startT: number;
  /** Recorded time the guess is about (a week later). */
  dueT: number;
  /** epoch ms */
  madeAt: number;
}

export type PredictionState =
  { ready: false } | { ready: true; actual: LatLng; start: LatLng; week: JourneyPoint[]; stars: 0 | 1 | 2 | 3; offKm: number; movedKm: number };

/** Whether your replay (at recorded time `trackTime`) has reached the guessed day yet, and if so, how you did. */
export function predictionState(p: Prediction, points: JourneyPoint[], trackTime: number): PredictionState {
  if (points.length === 0 || trackTime < p.dueT) return { ready: false };
  const start = upTo(points, p.startT).position;
  const end = upTo(points, p.dueT);
  return { ready: true, actual: end.position, start, week: end.path.filter((q) => q.t >= p.startT), ...starsFor(start, end.position, p.guess) };
}

export interface GuessResult {
  stars: number;
  /** epoch ms */
  at: number;
}

export type GuessBadgeId = 'first' | 'bullseye' | 'stars25' | 'stars100';

/** When a week-ahead guess can be checked, rounded up to the hour: "Monday, Dec 21 after 3 pm". */
export function readyLabel(t: number): string {
  const d = new Date(t);
  if (d.getMinutes() || d.getSeconds() || d.getMilliseconds()) {
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() + 1);
  }
  const day = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const h = d.getHours();
  return `${day} after ${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;
}

export function guessBadges(results: GuessResult[]): { id: GuessBadgeId; title: string; at: number | null }[] {
  const sorted = [...results].sort((a, b) => a.at - b.at);
  let total = 0;
  let at25: number | null = null;
  let at100: number | null = null;
  for (const r of sorted) {
    total += r.stars;
    if (at25 == null && total >= 25) at25 = r.at;
    if (at100 == null && total >= 100) at100 = r.at;
  }
  return [
    { id: 'first', title: 'First guess', at: sorted[0]?.at ?? null },
    { id: 'bullseye', title: 'Bullseye', at: sorted.find((r) => r.stars === 3)?.at ?? null },
    { id: 'stars25', title: 'Sharp eye: 25 stars', at: at25 },
    { id: 'stars100', title: 'Master tracker: 100 stars', at: at100 },
  ];
}
