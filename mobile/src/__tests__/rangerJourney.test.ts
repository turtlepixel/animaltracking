import { computeBiomeProgress } from '../impact';
import { buildMoments, type FollowedMilestone } from '../rangerJourney';
import type { Adoption, Animal, Species } from '../types';

const turtle = { id: 's-turtle', common_name: 'Loggerhead sea turtle', biome: 'ocean', fun_facts: [] } as unknown as Species;
const animal = (id: string, name: string) => ({ id, name, species_id: turtle.id, species: turtle, total_km: 0 }) as unknown as Animal;
const adopt = (a: Animal, when: string) => ({ id: `ad-${a.id}`, animal_id: a.id, adopted_at: when, animal: a }) as unknown as Adoption;

const lola = animal('lola', 'Lola');
const kai = animal('kai', 'Kai');
const pip = animal('pip', 'Pip');

function moments(adoptions: Adoption[], milestones: FollowedMilestone[] = []) {
  return buildMoments({ adoptions, milestones, progress: computeBiomeProgress(adoptions, [turtle]) });
}

test('newest first, with the badge above the meeting that earned it', () => {
  const m = moments([adopt(lola, '2026-11-01T10:00:00Z'), adopt(kai, '2026-11-20T10:00:00Z')]);
  expect(m.map((x) => x.title)).toEqual(['You met Kai', 'You earned the Ocean badge', 'You met Lola']);
  expect(m[0].href).toBe('/card/kai');
  expect(m[1].href).toBe('/biome/ocean');
});

test('the third animal in a habitat earns the Explorer relic', () => {
  const m = moments([adopt(lola, '2026-11-01T00:00:00Z'), adopt(kai, '2026-11-02T00:00:00Z'), adopt(pip, '2026-11-03T00:00:00Z')]);
  expect(m[0]).toMatchObject({ kind: 'relic', title: 'Ocean Explorer relic' });
  expect(m.filter((x) => x.kind === 'relic')).toHaveLength(1);
});

test('milestones count only from the day you met the animal', () => {
  const m = moments(
    [adopt(lola, '2026-11-01T00:00:00Z')],
    [
      { animalId: 'lola', t: Date.parse('2019-03-12T00:00:00Z'), title: 'Reached the Azores', place: 'Azores' },
      { animalId: 'lola', t: Date.parse('2026-11-25T00:00:00Z'), title: 'Crossed the Gulf Stream', place: null },
      { animalId: 'someone-else', t: Date.parse('2026-11-26T00:00:00Z'), title: 'Not yours', place: null },
    ],
  );
  expect(m.filter((x) => x.kind === 'milestone').map((x) => x.title)).toEqual(['Lola: Crossed the Gulf Stream']);
  expect(m[0].href).toBe('/journey/lola');
});

test('distance relics have no date, so they never appear', () => {
  const far = { ...lola, total_km: 60_000 } as Animal;
  const m = moments([adopt(far, '2026-11-01T00:00:00Z')]);
  expect(m.map((x) => x.kind).sort()).toEqual(['badge', 'met']);
});

test('nothing in, nothing out', () => {
  expect(buildMoments({ adoptions: [], milestones: [], progress: [] })).toEqual([]);
});

import { replayMoments } from '@/rangerJourney';
import { DAY_MS, replayAt } from '@/replay';

test('followed milestones move to their replay dates, spoilers wait, and replay badges join in', () => {
  const T0 = Date.UTC(2019, 0, 1);
  const adoptedAt = Date.UTC(2026, 11, 1);
  const points = [0, 5, 10, 20].map((d, i) => ({ t: T0 + d * DAY_MS, lat: 0, lng: i, km: i * 80 }));
  const replay = replayAt(points, adoptedAt, adoptedAt + 9 * DAY_MS)!;
  const infos = new Map([['a', { animalId: 'a', adoptedAt, notify: true, journey: { points, milestones: [] }, replay }]]);
  const out = replayMoments(
    [
      { animalId: 'a', t: T0, title: 'Tagged', place: null },
      { animalId: 'a', t: T0 + 5 * DAY_MS, title: 'Halfway point', place: null },
      { animalId: 'a', t: T0 + 15 * DAY_MS, title: 'Tagged again', place: null },
      { animalId: 'other', t: 123, title: 'Untouched', place: null },
    ],
    infos as never,
  );
  expect(out.map((m) => [m.title, m.t])).toEqual([
    ['Tagged', adoptedAt],
    ['Untouched', 123],
    ['100 km together', adoptedAt + 6.25 * DAY_MS],
    ['First week together', adoptedAt + 7 * DAY_MS],
  ]);
});

test('game badges you earn show up in your journey and open Learn & play', () => {
  const m = buildMoments({
    adoptions: [adopt(lola, '2026-11-01T10:00:00Z')],
    milestones: [],
    progress: [],
    games: [
      { id: 'first', title: 'First guess', at: Date.parse('2026-11-05T10:00:00Z') },
      { id: 'bullseye', title: 'Bullseye', at: null },
    ],
  });
  expect(m[0]).toMatchObject({ kind: 'badge', title: 'You earned "First guess"', sub: 'Where next?', href: '/cards?view=play' });
  expect(m.map((x) => x.title)).not.toContain('You earned "Bullseye"');
});
