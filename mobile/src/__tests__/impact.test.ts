import type { BiomeId } from '@/biomes';
import { computeBiomeProgress, relicRuleText, unlockedSkins, type RelicRule } from '@/impact';
import type { Adoption, Species } from '@/types';

const sp = (id: string, biome: BiomeId | null) => ({ id, common_name: id, biome }) as Species;
const species = [sp('turtle', 'ocean'), sp('whale', 'ocean'), sp('wolf', 'forest'), sp('mystery', null)];
const ad = (speciesId: string, km: number, at: string) =>
  ({ adopted_at: at, animal: { total_km: km, species: species.find((s) => s.id === speciesId) } }) as Adoption;

test('new user: every biome at level 1', () => {
  const p = computeBiomeProgress([], species);
  expect(p.map((b) => b.level)).toEqual([1, 1, 1, 1]);
  expect(p.every((b) => b.nextLevelProgress === 0)).toBe(true);
  expect(unlockedSkins(p)).toEqual(['satellite', 'classic', 'wanderwild']);
});
test('one ocean animal', () => {
  const ocean = computeBiomeProgress([ad('turtle', 2000, '2026-09-25T10:00:00Z')], species)[0];
  expect(ocean).toMatchObject({ speciesTotal: 2, speciesCollected: 1, animalsCollected: 1, relicsEarned: 2, level: 3 });
  expect(ocean.relics.find((r) => r.rule.id === 'ocean-beginner')?.earnedAt).toBe('2026-09-25T10:00:00Z');
  expect(ocean.caretakers.find((r) => r.rule.speciesId === 'turtle')?.earned).toBe(true);
  expect(unlockedSkins([ocean])).toContain('ocean');
});
test('species without a biome is ignored', () => {
  const p = computeBiomeProgress([ad('mystery', 5000, '2026-09-25T10:00:00Z')], species);
  expect(p.reduce((n, b) => n + b.animalsCollected, 0)).toBe(0);
});
test('rule text honours units', () => {
  const rule = { id: 'ocean-tracker-1', biome: 'ocean', title: 'Ocean Tracker I', kind: 'km', target: 1000 } as RelicRule;
  expect(relicRuleText(rule, 'imperial')).toBe('Ocean animals travel 621 mi');
});

test('distance relics count the distance travelled so far in your replay, when known', () => {
  const turtle = { ...ad('turtle', 20000, '2026-09-25T10:00:00Z'), animal_id: 't1' } as Adoption;
  const before = computeBiomeProgress([turtle], species)[0];
  expect(before.km).toBe(20000);
  const soFar = computeBiomeProgress([turtle], species, new Map([['t1', 1500]]))[0];
  expect(soFar.km).toBe(1500);
  expect(soFar.relics.find((r) => r.rule.id === 'ocean-tracker-2')?.earned).toBe(false);
});

test('an owned animal whose distance so far is not known yet counts 0 km, not its whole record', () => {
  const turtle = { ...ad('turtle', 20000, '2026-09-25T10:00:00Z'), animal_id: 't1' } as Adoption;
  expect(computeBiomeProgress([turtle], species, new Map())[0].km).toBe(0);
});
