import type { GlobePoint } from './api';
import type { Replay } from './replay';

/** Your animals on the globe at today's replay position (heading from the fix before); other points unchanged. */
export function atTodaysPlace(points: GlobePoint[], replays: Map<string, Replay>): GlobePoint[] {
  return points.map((p) => {
    const r = replays.get(p.animal_id);
    if (!r) return p;
    const prev = r.path.length >= 2 ? r.path[r.path.length - 2] : null;
    return { ...p, lat: r.position.lat, lng: r.position.lng, from_lat: prev?.lat ?? null, from_lng: prev?.lng ?? null };
  });
}
