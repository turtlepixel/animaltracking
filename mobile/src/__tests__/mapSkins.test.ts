import { effectiveSkin, MAP_SKINS } from '@/mapSkins';
import type { MapSkinId } from '@/prefs';

const free: MapSkinId[] = ['satellite', 'classic', 'wanderwild'];

test('free skins always apply', () => expect(effectiveSkin('classic', free)).toBe('classic'));
test('a locked premium skin falls back to satellite', () => expect(effectiveSkin('ocean', free)).toBe('satellite'));
test('an unlocked premium skin applies', () => expect(effectiveSkin('ocean', [...free, 'ocean'])).toBe('ocean'));
test('catalogue marks the four biome skins premium', () => {
  expect(Object.values(MAP_SKINS).filter((s) => s.premium)).toHaveLength(4);
});
