import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getAllSpecies, getMyAnimals } from './api';
import { computeBiomeProgress } from './impact';
import type { Adoption, Species } from './types';
import { useReplays } from './useReplays';

/**
 * Your adoptions + all species, reloaded on focus, folded into biome progress.
 * Distance relics count each animal's distance so far in its replay.
 */
export function useImpactProgress() {
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { replays } = useReplays(adoptions);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getMyAnimals(), getAllSpecies()])
        .then(([a, s]) => {
          if (!active) return;
          setAdoptions(a);
          setSpecies(s);
        })
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  const progress = useMemo(() => {
    const kmSoFar = new Map([...replays].map(([id, r]) => [id, r.replay.km]));
    return computeBiomeProgress(adoptions, species, kmSoFar);
  }, [adoptions, species, replays]);
  return { adoptions, species, progress, replays, loaded };
}
