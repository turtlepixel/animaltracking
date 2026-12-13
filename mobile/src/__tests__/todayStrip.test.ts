jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { DAY_MS, replayAt } from '@/replay';
import { todayLines } from '@/todayStrip';

const T0 = Date.UTC(2019, 0, 1);
const ADOPTED = Date.UTC(2026, 11, 1);
const points = Array.from({ length: 11 }, (_, d) => ({ t: T0 + d * DAY_MS, lat: 0, lng: d, km: d * 100 }));
const info = (id: string, now: number) => ({
  animalId: id,
  adoptedAt: ADOPTED,
  notify: true,
  journey: { points, milestones: [] },
  replay: replayAt(points, ADOPTED, now)!,
});

test('says how far each animal went since your last visit, newest news first, up to three lines', () => {
  const now = ADOPTED + 3 * DAY_MS;
  const lines = todayLines(
    [info('a', now), info('b', now)] as never,
    { a: { km: 250, at: ADOPTED + 2 * DAY_MS }, b: { km: 300, at: now } },
    new Map([
      ['a', 'Tortuga'],
      ['b', 'Kai'],
    ]),
    'metric',
  );
  expect(lines).toEqual([{ animalId: 'a', text: 'Tortuga travelled 50.0 km since your last visit' }]);
});

test('a badge reached since your last visit is the news; an animal you never opened invites a first look', () => {
  const now = ADOPTED + 8 * DAY_MS;
  const lines = todayLines(
    [info('a', now), info('c', now)] as never,
    { a: { km: 800, at: ADOPTED + 6 * DAY_MS } },
    new Map([
      ['a', 'Tortuga'],
      ['c', 'Luna'],
    ]),
    'metric',
  );
  expect(lines).toEqual([
    { animalId: 'a', text: 'Tortuga: First week together!' },
    { animalId: 'c', text: 'Day 9 of Luna’s journey: see where Luna is today' },
  ]);
});
