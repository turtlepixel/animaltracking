import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getAllSpecies, getMyAnimals } from './api';
import { computeBiomeProgress } from './impact';
import type { Adoption, Species } from './types';

/** Your adoptions + all species, reloaded on focus, folded into biome progress. */
export function useImpactProgress() {
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  const [loaded, setLoaded] = useState(false);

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

  const progress = useMemo(() => computeBiomeProgress(adoptions, species), [adoptions, species]);
  return { adoptions, species, progress, loaded };
}
