import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getCatalogAnimals, getMyAnimals, getSpeciesPaintings } from './api';
import { buildCatalog, type Catalog } from './cardCatalog';

const EMPTY: Catalog = { sets: [], byId: new Map(), owned: 0, total: 0 };

/**
 * The card collection, reloaded whenever the screen comes into focus (a new
 * reveal or a sync should show up when you come back). Paintings are a
 * nice-to-have, so a failure there just leaves the fallback art.
 */
export function useCatalog(): { catalog: Catalog; loaded: boolean; failed: boolean } {
  const [catalog, setCatalog] = useState<Catalog>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getCatalogAnimals(), getMyAnimals(), getSpeciesPaintings().catch(() => new Map<string, string>())])
        .then(([animals, mine, paintings]) => {
          if (!active) return;
          setCatalog(buildCatalog(animals, mine, paintings));
          setFailed(false);
        })
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  return { catalog, loaded, failed };
}
