import type { MapSkinId } from './prefs';
import { biome, colors } from './theme';

// Map skins for the globe and journey maps. Premium skins unlock when their
// biome reaches level 2; until custom Mapbox Studio styles exist they reuse
// standard Mapbox styles.
export interface MapSkin {
  label: string;
  styleURL: string;
  projection: 'globe' | 'mercator';
  premium: boolean;
  /** Swatch colour for the settings sheet. */
  preview: string;
}

export const MAP_SKINS: Record<MapSkinId, MapSkin> = {
  satellite: { label: 'Satellite', styleURL: 'mapbox://styles/mapbox/satellite-streets-v12', projection: 'globe', premium: false, preview: colors.forest },
  classic: { label: 'Classic', styleURL: 'mapbox://styles/mapbox/outdoors-v12', projection: 'globe', premium: false, preview: colors.sandDim },
  wanderwild: { label: 'Wanderwild', styleURL: 'mapbox://styles/mapbox/dark-v11', projection: 'globe', premium: false, preview: colors.night2 },
  ocean: { label: 'Ocean', styleURL: 'mapbox://styles/mapbox/navigation-night-v1', projection: 'globe', premium: true, preview: biome.ocean },
  savanna: { label: 'Savanna', styleURL: 'mapbox://styles/mapbox/light-v11', projection: 'globe', premium: true, preview: biome.savanna },
  forest: { label: 'Forest', styleURL: 'mapbox://styles/mapbox/streets-v12', projection: 'globe', premium: true, preview: biome.forest },
  skies: { label: 'Skies', styleURL: 'mapbox://styles/mapbox/navigation-day-v1', projection: 'globe', premium: true, preview: biome.skies },
};

export const FREE_SKIN_IDS: MapSkinId[] = ['satellite', 'classic', 'wanderwild'];
export const PREMIUM_SKIN_IDS: MapSkinId[] = ['ocean', 'savanna', 'forest', 'skies'];

/** The stored skin, unless it's a premium skin you no longer have unlocked. */
export function effectiveSkin(stored: MapSkinId, unlocked: MapSkinId[]): MapSkinId {
  return !MAP_SKINS[stored]?.premium || unlocked.includes(stored) ? stored : 'satellite';
}
