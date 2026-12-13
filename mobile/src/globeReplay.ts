import type { GlobePoint } from './api';
import type { Replay } from './replay';

/** Your animals on the globe at today's replay position (heading from the fix before). One whose replay isn't known yet is left off, never shown at the end of its record. */
export function atTodaysPlace(points: GlobePoint[], replays: Map<string, Replay>): GlobePoint[] {
  return points.flatMap((p) => {
    const r = replays.get(p.animal_id);
    if (!r) return [];
    const prev = r.path.length >= 2 ? r.path[r.path.length - 2] : null;
    return { ...p, lat: r.position.lat, lng: r.position.lng, from_lat: prev?.lat ?? null, from_lng: prev?.lng ?? null };
  });
}
