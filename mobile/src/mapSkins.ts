import type { MapSkinId } from './prefs';
import { biome, colors } from './theme';

// Map skins for the globe and journey maps. All are Mapbox "Standard" styles,
// configured at runtime through the `basemap` style import: that lets us hide
// clutter (road names, shop/POI icons, and on the globe even country names) and
// recolour land and water to our palette without a custom Mapbox Studio style.
// Premium skins unlock when their biome reaches level 2.

/** Config for the Standard style's `basemap` import (see StyleImport in @rnmapbox/maps). */
export type BasemapConfig = {
  lightPreset?: 'dawn' | 'day' | 'dusk' | 'night';
  theme?: 'default' | 'faded' | 'monochrome';
  showPlaceLabels?: boolean;
  showRoadLabels?: boolean;
  showPointOfInterestLabels?: boolean;
  showTransitLabels?: boolean;
  show3dObjects?: boolean;
  colorWater?: string;
  colorLand?: string;
  colorGreenspaces?: string;
};

export interface MapSkin {
  label: string;
  styleURL: string;
  projection: 'globe' | 'mercator';
  premium: boolean;
  /** Swatch colour for the settings sheet. */
  preview: string;
  basemap: BasemapConfig;
}

const STANDARD = 'mapbox://styles/mapbox/standard';
const SATELLITE = 'mapbox://styles/mapbox/standard-satellite';

// Clutter we never want: road names, shop/POI icons, transit, 3D buildings.
const CLEAN: BasemapConfig = { showRoadLabels: false, showPointOfInterestLabels: false, showTransitLabels: false, show3dObjects: false };

export const MAP_SKINS: Record<MapSkinId, MapSkin> = {
  satellite: { label: 'Satellite', styleURL: SATELLITE, projection: 'globe', premium: false, preview: colors.forest, basemap: { ...CLEAN } },
  classic: {
    label: 'Classic',
    styleURL: STANDARD,
    projection: 'globe',
    premium: false,
    preview: colors.sandDim,
    basemap: { ...CLEAN, theme: 'default', lightPreset: 'day' },
  },
  // The id keeps the app's old name because it is saved on phones.
  wanderwild: {
    label: 'Wanderling',
    styleURL: STANDARD,
    projection: 'globe',
    premium: false,
    preview: colors.night2,
    // Our own palette: navy seas, cream land.
    basemap: { ...CLEAN, lightPreset: 'day', colorWater: colors.night3, colorLand: colors.cream, colorGreenspaces: '#E8E2C8' },
  },
  ocean: {
    label: 'Ocean',
    styleURL: STANDARD,
    projection: 'globe',
    premium: true,
    preview: biome.ocean,
    basemap: { ...CLEAN, lightPreset: 'night' },
  },
  savanna: {
    label: 'Savanna',
    styleURL: STANDARD,
    projection: 'globe',
    premium: true,
    preview: biome.savanna,
    basemap: { ...CLEAN, lightPreset: 'dusk' },
  },
  forest: {
    label: 'Forest',
    styleURL: STANDARD,
    projection: 'globe',
    premium: true,
    preview: biome.forest,
    basemap: { ...CLEAN, theme: 'faded', lightPreset: 'day' },
  },
  skies: { label: 'Skies', styleURL: STANDARD, projection: 'globe', premium: true, preview: biome.skies, basemap: { ...CLEAN, lightPreset: 'dawn' } },
};

/** The globe shows many animals worldwide: no place names at all, so markers stand out. */
export function globeBasemap(skin: MapSkin): BasemapConfig {
  return { ...skin.basemap, showPlaceLabels: false };
}

/** A single animal's journey: keep place names so you can tell where it went. */
export function journeyBasemap(skin: MapSkin): BasemapConfig {
  return { ...skin.basemap, showPlaceLabels: true };
}

export const FREE_SKIN_IDS: MapSkinId[] = ['satellite', 'classic', 'wanderwild'];
export const PREMIUM_SKIN_IDS: MapSkinId[] = ['ocean', 'savanna', 'forest', 'skies'];

/** The stored skin, unless it's a premium skin you no longer have unlocked. */
export function effectiveSkin(stored: MapSkinId, unlocked: MapSkinId[]): MapSkinId {
  return !MAP_SKINS[stored]?.premium || unlocked.includes(stored) ? stored : 'satellite';
}
