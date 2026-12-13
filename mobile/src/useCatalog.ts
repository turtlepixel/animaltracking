import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getCatalogAnimals, getMyAnimals, getSpeciesPaintings } from './api';
import { buildCatalog, type Catalog } from './cardCatalog';
import type { Replay } from './replay';
import type { Adoption, Animal } from './types';
import { useReplays, type ReplayInfo } from './useReplays';

const NONE: Adoption[] = [];

/**
 * The card collection, reloaded whenever the screen comes into focus (a new
 * reveal or a sync should show up when you come back). Paintings are a
 * nice-to-have, so a failure there just leaves the fallback art. Owned cards
 * show the distance and days so far in each animal's replay.
 */
export function useCatalog(): {
  catalog: Catalog;
  loaded: boolean;
  failed: boolean;
  replays: Map<string, ReplayInfo>;
  /** Today's replays are in for every animal you own (those whose track loaded). */
  replaysLoaded: boolean;
} {
  const [data, setData] = useState<{ animals: Animal[]; mine: Adoption[]; paintings: Map<string, string> } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { replays, loaded: replaysReady } = useReplays(data?.mine ?? NONE);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getCatalogAnimals(), getMyAnimals(), getSpeciesPaintings().catch(() => new Map<string, string>())])
        .then(([animals, mine, paintings]) => {
          if (!active) return;
          setData({ animals, mine, paintings });
          setFailed(false);
        })
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  const catalog = useMemo<Catalog>(() => {
    if (!data) return { sets: [], byId: new Map(), owned: 0, total: 0 };
    const today = new Map<string, Replay>([...replays].map(([id, r]) => [id, r.replay]));
    return buildCatalog(data.animals, data.mine, data.paintings, today);
  }, [data, replays]);

  return { catalog, loaded, failed, replays, replaysLoaded: loaded && !!data && replaysReady };
}
