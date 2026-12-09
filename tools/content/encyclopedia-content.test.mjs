// The real encyclopedia content: every file passes the rules, the set is
// complete, and topic icons exist in the app's icon set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { validateContent } from './encyclopedia.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (dir) =>
  readdirSync(path.join(HERE, 'encyclopedia', dir))
    .filter((n) => n.endsWith('.json'))
    .map((n) => ({ name: n, data: JSON.parse(readFileSync(path.join(HERE, 'encyclopedia', dir, n), 'utf8')) }));
const species = read('species');
const topics = read('topics');

// The species table (14 rows, December 2026).
const SPECIES = [
  'African elephant',
  'Eurasian curlew',
  'Eurasian oystercatcher',
  'Eurasian spoonbill',
  'European herring gull',
  'Galápagos giant tortoise',
  'Gray wolf',
  'Humpback whale',
  'Lesser black-backed gull',
  'Loggerhead sea turtle',
  'Mediterranean gull',
  'Osprey',
  'Turkey vulture',
  'Western marsh harrier',
];

const TOPICS = {
  'the-ocean': ['ocean', 1],
  'plastic-in-the-sea': ['ocean', 2],
  'the-savanna': ['savanna', 1],
  'the-forest': ['forest', 1],
  'losing-a-home': ['forest', 2],
  'the-skies': ['skies', 1],
  'why-animals-migrate': [null, 1],
  'how-satellite-tags-work': [null, 2],
  'what-endangered-means': [null, 3],
  'how-people-protect-animals': [null, 4],
};

test('every content file passes the rules', () => {
  for (const f of [...species, ...topics]) assert.deepEqual(validateContent(f.data), [], f.name);
});

test('there is one file for each of the 14 species', () => {
  assert.deepEqual(species.map((f) => f.data.species).sort(), [...SPECIES].sort());
});

test('the ten topics have their agreed habitat and position', () => {
  const got = Object.fromEntries(topics.map((f) => [f.data.topic.id, [f.data.topic.biome ?? null, f.data.topic.position]]));
  assert.deepEqual(got, TOPICS);
});

test('every topic links at least one real species', () => {
  for (const f of topics) {
    assert.ok(f.data.topic.species.length > 0, f.name);
    for (const n of f.data.topic.species) assert.ok(SPECIES.includes(n), `${f.name}: ${n}`);
  }
});

test('topic icons exist in the app', () => {
  const src = readFileSync(path.join(HERE, '../../mobile/src/components/Icon.tsx'), 'utf8');
  const union = src.slice(src.indexOf('export type IconName'), src.indexOf(';', src.indexOf('export type IconName')));
  const names = new Set([...union.matchAll(/'([a-zA-Z]+)'/g)].map((m) => m[1]));
  for (const f of topics) assert.ok(names.has(f.data.topic.icon), `${f.name}: ${f.data.topic.icon}`);
});

test('no two cards in a file share a title', () => {
  for (const f of [...species, ...topics]) {
    const titles = f.data.cards.map((c) => c.title.trim().toLowerCase());
    assert.equal(new Set(titles).size, titles.length, f.name);
  }
});
