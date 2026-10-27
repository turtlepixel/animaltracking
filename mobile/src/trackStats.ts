import type { JourneyPoint } from './types';

// The four numbers on the About tab, derived from the (downsampled) track.
export interface TrackStats {
  kmSinceLast: number;
  totalKm: number;
  kmhSinceLast: number | null;
  kmhSinceRelease: number | null;
}

const MS_PER_HOUR = 3_600_000;

function speed(km: number, ms: number): number | null {
  return ms > 0 ? km / (ms / MS_PER_HOUR) : null;
}

/** Null below two points; a speed is null when no time elapsed. */
export function computeTrackStats(points: JourneyPoint[]): TrackStats | null {
  if (points.length < 2) return null;
  const first = points[0];
  const prev = points[points.length - 2];
  const last = points[points.length - 1];
  const kmSinceLast = last.km - prev.km;
  return {
    kmSinceLast,
    totalKm: last.km,
    kmhSinceLast: speed(kmSinceLast, last.t - prev.t),
    kmhSinceRelease: speed(last.km - first.km, last.t - first.t),
  };
}
