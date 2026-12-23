import { buildCatalog, cardLine, firstOwnedOf, formatCardNo, liveStatus, nextToCollect, speciesInSet } from '@/cardCatalog';
import type { Adoption, Animal, Species } from '@/types';

const sp = (id: string, name: string, biome: Species['biome'], extra: Partial<Species> = {}) =>
  ({ id, common_name: name, biome, fun_facts: [], ...extra }) as Species;
const turtle = sp('s-turtle', 'Loggerhead sea turtle', 'ocean');
const whale = sp('s-whale', 'Humpback whale', 'ocean');
const wolf = sp('s-wolf', 'Gray wolf', 'forest');
const gull = sp('s-gull', 'Herring gull', 'skies');
const odd = sp('s-odd', 'Mystery newt', null);

const an = (id: string, name: string, species: Species, extra: Partial<Animal> = {}) =>
  ({
    id,
    name,
    species_id: species.id,
    species,
    rarity: 'common',
    status: 'active',
    is_assignable: true,
    total_km: 0,
    total_days: 0,
    ...extra,
  }) as Animal;

const animals = [
  an('a-wolf', 'Ash', wolf),
  an('a-kai', 'Kai', turtle, { rarity: 'legendary' }),
  an('a-luna', 'Luna', turtle, { rarity: 'rare' }),
  an('a-bea', 'Bea', turtle),
  an('a-hump', 'Ola', whale),
  an('a-gull', 'Gil', gull),
  an('a-gone', 'Gone', gull, { is_assignable: false }),
];
const own = (animal: Animal, id = `ad-${animal.id}`) => ({ id, animal_id: animal.id, animal }) as Adoption;

test('orders by habitat, species, rarity, then name and numbers 1..N', () => {
  const c = buildCatalog(animals, [], new Map());
  expect(c.sets.map((s) => s.id)).toEqual(['ocean', 'forest', 'skies']);
  const ocean = c.sets[0].cards.map((e) => e.animal.name);
  // Humpback before Loggerhead (species name), then common → rare → legendary.
  expect(ocean).toEqual(['Ola', 'Bea', 'Luna', 'Kai']);
  expect(c.sets.flatMap((s) => s.cards.map((e) => e.no))).toEqual([1, 2, 3, 4, 5, 6]);
  expect(c.total).toBe(6);
});

test('unassignable animals are left out unless you own them', () => {
  expect(buildCatalog(animals, [], new Map()).byId.has('a-gone')).toBe(false);
  const c = buildCatalog(animals, [own(animals[6])], new Map());
  expect(c.byId.get('a-gone')?.owned).toBe(true);
  expect(c.total).toBe(7);
});

test('owned animals missing from the catalog still appear', () => {
  const stray = an('a-stray', 'Stray', wolf);
  const c = buildCatalog(animals, [own(stray)], new Map());
  expect(c.byId.get('a-stray')).toMatchObject({ owned: true, adoptionId: 'ad-a-stray' });
});

test('set counts and completion', () => {
  const c = buildCatalog(animals, [own(animals[0])], new Map());
  const forest = c.sets.find((s) => s.id === 'forest')!;
  expect(forest).toMatchObject({ owned: 1, total: 1, complete: true });
  expect(c.sets.find((s) => s.id === 'ocean')).toMatchObject({ owned: 0, total: 4, complete: false });
  expect(c.owned).toBe(1);
});

test('a species without a habitat goes into "other", shown only when it has cards', () => {
  expect(buildCatalog(animals, [], new Map()).sets.some((s) => s.id === 'other')).toBe(false);
  const c = buildCatalog([...animals, an('a-newt', 'Newt', odd)], [], new Map());
  expect(c.sets.at(-1)?.id).toBe('other');
});

test('art prefers the species painting, then the product banner', () => {
  const painted = sp('s-p', 'Painted', 'skies', { card_painting: 'https://x/card.jpg' });
  const c = buildCatalog(
    [an('a-p', 'P', painted), an('a-kai', 'Kai', turtle)],
    [],
    new Map([
      ['s-p', 'https://x/banner-p.jpg'],
      ['s-turtle', 'https://x/banner-turtle.jpg'],
    ]),
  );
  expect(c.byId.get('a-p')?.art).toBe('https://x/card.jpg');
  expect(c.byId.get('a-kai')?.art).toBe('https://x/banner-turtle.jpg');
  expect(buildCatalog([an('a-gil', 'Gil', gull)], [], new Map()).byId.get('a-gil')?.art).toBeNull();
});

test('card number padding', () => {
  expect(formatCardNo(7, 32)).toBe('007/32');
  expect(formatCardNo(12, 1200)).toBe('0012/1200');
});

test('status is active only when the tag says so', () => {
  expect(liveStatus({ status: 'active' })).toBe('active');
  expect(liveStatus({ status: 'ended' })).toBe('quiet');
});

test('card line: first sentence of the story, else a fun fact', () => {
  expect(cardLine({ story: 'Kai swam to Mexico. Then back again.', species: turtle } as Animal)).toBe('Kai swam to Mexico.');
  expect(cardLine({ story: null, species: { ...turtle, fun_facts: ['They nest where they hatched.'] } } as Animal)).toBe(
    'They nest where they hatched.',
  );
  expect(cardLine({ story: '  ', species: turtle } as Animal)).toBeNull();
});

describe('speciesInSet', () => {
  const ocean = (owned: Animal[]) =>
    buildCatalog(
      animals,
      owned.map((a) => own(a)),
      new Map([['s-whale', 'whale.jpg']]),
    ).sets[0];
  const [, kai, luna, bea, ola] = animals;

  test('one entry per species, by name when nothing is collected', () => {
    const list = speciesInSet(ocean([]));
    expect(list.map((s) => [s.name, s.owned, s.total])).toEqual([
      ['Humpback whale', 0, 1],
      ['Loggerhead sea turtle', 0, 3],
    ]);
    expect(list[0].art).toBe('whale.jpg');
  });

  test('species you have collected from come first', () => {
    expect(speciesInSet(ocean([luna])).map((s) => [s.name, s.owned])).toEqual([
      ['Loggerhead sea turtle', 1],
      ['Humpback whale', 0],
    ]);
  });

  test('firstMissingId skips collected animals and is null once the species is complete', () => {
    expect(speciesInSet(ocean([bea]))[0].firstMissingId).toBe('a-luna');
    expect(speciesInSet(ocean([bea, luna, kai]))[0].firstMissingId).toBeNull();
    expect(speciesInSet(ocean([ola]))[0].firstMissingId).toBeNull();
  });

  test('falls back to the species photo, then to no picture', () => {
    const withPhoto = sp('s-p', 'Puffin', 'skies', { hero_image: 'puffin.jpg' });
    const set = buildCatalog([an('p', 'Pip', withPhoto), an('g', 'Gil', gull)], [], new Map()).sets[0];
    expect(speciesInSet(set).map((s) => s.art)).toEqual([null, 'puffin.jpg']);
  });

  test('an empty set has no species', () => {
    expect(speciesInSet({ id: 'ocean', cards: [], owned: 0, total: 0, complete: false })).toEqual([]);
  });
});

describe('nextToCollect', () => {
  const [ash, kai, , bea, ola, gil] = animals;
  const next = (owned: Animal[]) =>
    nextToCollect(
      buildCatalog(
        animals,
        owned.map((a) => own(a)),
        new Map(),
      ),
    );

  test('with nothing collected, the first species of the first habitat', () => {
    expect(next([])).toMatchObject({ set: { id: 'ocean' }, species: { name: 'Humpback whale' } });
  });

  test('the set closest to complete wins', () => {
    // Ocean 1 of 4, Forest 1 of 1 (complete), Skies 1 of 1 (complete) -> Ocean.
    expect(next([bea, ash, gil])?.set.id).toBe('ocean');
    // Ocean 2 of 4 (50%) beats nothing else open.
    const r = next([bea, kai]);
    expect(r?.set.id).toBe('ocean');
    expect(r?.species.name).toBe('Humpback whale');
    // Every species met: the one with cards left.
    expect(next([bea, ola])?.species.name).toBe('Loggerhead sea turtle');
  });

  test('ties go to habitat order', () => {
    // Ocean 0 of 4, Forest 0 of 1, Skies 0 of 1 -> Ocean first.
    expect(next([])?.set.id).toBe('ocean');
    // Forest 1 of 1 done; Ocean 1 of 4 (25%) vs Skies 0 of 1 -> Ocean.
    expect(next([ola, ash])?.set.id).toBe('ocean');
  });

  test('a species you have not met comes before one you already follow', () => {
    // Turtle is met (Bea) and still has cards to find; the whale is new.
    expect(next([bea])?.species.name).toBe('Humpback whale');
  });

  test('null once everything is collected', () => {
    expect(next(animals.filter((a) => a.is_assignable !== false))).toBeNull();
  });
});

test('firstOwnedOf finds your animal of a species, in catalog order', () => {
  const c = buildCatalog(animals, [own(animals[2]), own(animals[1])], new Map());
  // Luna (rare) comes before Kai (legendary) in the catalog.
  expect(firstOwnedOf(c, turtle.id)?.animal.name).toBe('Luna');
});

test('firstOwnedOf is null when you own none of that species', () => {
  const c = buildCatalog(animals, [own(animals[0])], new Map());
  expect(firstOwnedOf(c, turtle.id)).toBeNull();
});

test('owned cards show the distance and days so far in their replay; others keep the record', () => {
  const mine = animals[0];
  const replay = { day: 4, km: 321.4 } as import('@/replay').Replay;
  const c = buildCatalog(animals, [own(mine)], new Map(), new Map([[mine.id, replay]]));
  expect(c.byId.get(mine.id)!.animal).toMatchObject({ total_km: 321, total_days: 4 });
  expect(c.byId.get(animals[1].id)!.animal).toBe(animals[1]);
});
