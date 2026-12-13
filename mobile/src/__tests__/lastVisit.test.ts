jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { getLastVisits, markVisited, newSince } from '@/lastVisit';

test('first visit: nothing new to report', () => {
  expect(newSince(undefined, 500)).toBeNull();
});

test('reports the distance travelled since the last visit, ignoring tiny moves', () => {
  expect(newSince({ km: 100, at: 0 }, 138.4)).toBe(38);
  expect(newSince({ km: 100, at: 0 }, 100.4)).toBeNull();
});

test('visits are remembered per animal', async () => {
  await markVisited('a', 120);
  await markVisited('b', 7);
  const v = await getLastVisits();
  expect(v.a.km).toBe(120);
  expect(v.b.km).toBe(7);
});
