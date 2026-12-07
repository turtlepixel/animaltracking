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

test("milestones count only from the day you met the animal", () => {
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
