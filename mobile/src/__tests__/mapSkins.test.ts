import { effectiveSkin, globeBasemap, journeyBasemap, MAP_SKINS } from '@/mapSkins';
import type { MapSkinId } from '@/prefs';

const free: MapSkinId[] = ['satellite', 'classic', 'wanderwild'];

test('free skins always apply', () => expect(effectiveSkin('classic', free)).toBe('classic'));
test('a locked premium skin falls back to satellite', () => expect(effectiveSkin('ocean', free)).toBe('satellite'));
test('an unlocked premium skin applies', () => expect(effectiveSkin('ocean', [...free, 'ocean'])).toBe('ocean'));
test('catalogue marks the four biome skins premium', () => {
  expect(Object.values(MAP_SKINS).filter((s) => s.premium)).toHaveLength(4);
});
test('every skin is a configurable Standard style with road and POI labels off', () => {
  for (const s of Object.values(MAP_SKINS)) {
    expect(s.styleURL).toMatch(/^mapbox:\/\/styles\/mapbox\/standard(-satellite)?$/);
    expect(s.basemap.showPointOfInterestLabels).toBe(false);
    expect(s.basemap.showRoadLabels).toBe(false);
  }
});
test('the globe hides place names; the journey map can keep them', () => {
  expect(globeBasemap(MAP_SKINS.classic).showPlaceLabels).toBe(false);
  expect(journeyBasemap(MAP_SKINS.classic).showPlaceLabels).toBe(true);
});
