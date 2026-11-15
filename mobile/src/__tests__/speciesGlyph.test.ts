import { glyphKeyFor } from '@/speciesGlyph';

test('each roster species gets its own silhouette', () => {
  const cases: [string, string][] = [
    ['Loggerhead sea turtle', 'turtle'],
    ['Humpback whale', 'whale'],
    ['Gray wolf', 'wolf'],
    ['Galápagos giant tortoise', 'tortoise'],
    ['African elephant', 'elephant'],
    ['Osprey', 'osprey'],
    ['Turkey vulture', 'vulture'],
    ['Eurasian curlew', 'curlew'],
    ['Eurasian oystercatcher', 'oystercatcher'],
    ['Eurasian spoonbill', 'spoonbill'],
    ['Herring gull', 'herringGull'],
    ['Lesser black-backed gull', 'lesserBlackBackedGull'],
    ['Mediterranean gull', 'mediterraneanGull'],
    ['Western marsh harrier', 'harrier'],
  ];
  for (const [name, key] of cases) expect(glyphKeyFor(name, 'air')).toBe(key);
});
test('unknown species fall back by category', () => {
  expect(glyphKeyFor('Leatherback', 'sea')).toBe('turtle');
  expect(glyphKeyFor('Lynx', 'land')).toBe('wolf');
  expect(glyphKeyFor('Stork', 'air')).toBe('osprey');
});
