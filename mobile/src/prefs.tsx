import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Units } from './units';

export type MapSkinId = 'satellite' | 'classic' | 'wanderwild' | 'ocean' | 'savanna' | 'forest' | 'skies';

interface Prefs {
  units: Units;
  hideInactive: boolean;
  mapSkin: MapSkinId;
}

interface PrefsState extends Prefs {
  setUnits(u: Units): void;
  setHideInactive(v: boolean): void;
  setMapSkin(id: MapSkinId): void;
}

const STORAGE_KEY = 'wanderwild.prefs.v1';
const DEFAULTS: Prefs = { units: 'metric', hideInactive: false, mapSkin: 'satellite' };

const PrefsContext = createContext<PrefsState>({
  ...DEFAULTS,
  setUnits: () => {},
  setHideInactive: () => {},
  setMapSkin: () => {},
});

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);

  // Read once on mount. Storage can fail (or be empty) — defaults still render.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) });
      } catch {
        // keep defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<PrefsState>(
    () => ({
      ...prefs,
      setUnits: (units) => update({ units }),
      setHideInactive: (hideInactive) => update({ hideInactive }),
      setMapSkin: (mapSkin) => update({ mapSkin }),
    }),
    [prefs, update],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);
