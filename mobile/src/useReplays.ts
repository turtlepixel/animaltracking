import { useEffect, useMemo, useState } from 'react';
import { getJourney } from './api';
import { replayAt, type Replay } from './replay';
import type { Adoption, Journey } from './types';

// Your animals' tracks, fetched once per session (recorded tracks don't
// change) and shared by every screen that shows a replay.
const POINTS = 400;
const cache = new Map<string, Promise<Journey | null>>();

export function loadJourney(animalId: string): Promise<Journey | null> {
  let p = cache.get(animalId);
  if (!p) {
    p = getJourney(animalId, POINTS).catch(() => {
      cache.delete(animalId); // try again next time
      return null;
    });
    cache.set(animalId, p);
  }
  return p;
}

export interface ReplayInfo {
  animalId: string;
  adoptedAt: number;
  /** The animal's bell (alerts on). */
  notify: boolean;
  journey: Journey;
  replay: Replay;
}

/** Today's replay for each of your animals with a track, keyed by animal id. */
export function useReplays(adoptions: Adoption[]): { replays: Map<string, ReplayInfo>; loaded: boolean } {
  const [journeys, setJourneys] = useState<Map<string, Journey>>(new Map());
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const ids = adoptions.map((a) => a.animal_id).join(',');

  useEffect(() => {
    let active = true;
    const list = ids ? ids.split(',') : [];
    Promise.all(list.map((id) => loadJourney(id).then((j) => [id, j] as const))).then((pairs) => {
      if (!active) return;
      setJourneys(new Map(pairs.filter((p): p is readonly [string, Journey] => !!p[1]).map(([id, j]) => [id, j])));
      setLoadedFor(ids);
    });
    return () => {
      active = false;
    };
  }, [ids]);

  const replays = useMemo(() => {
    const now = Date.now();
    const out = new Map<string, ReplayInfo>();
    for (const ad of adoptions) {
      const journey = journeys.get(ad.animal_id);
      const adoptedAt = Date.parse(ad.adopted_at);
      if (!journey || !Number.isFinite(adoptedAt)) continue;
      const replay = replayAt(journey.points, adoptedAt, now);
      if (replay) out.set(ad.animal_id, { animalId: ad.animal_id, adoptedAt, notify: ad.notify !== false, journey, replay });
    }
    return out;
  }, [adoptions, journeys]);

  return { replays, loaded: loadedFor === ids };
}
