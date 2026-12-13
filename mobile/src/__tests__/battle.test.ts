import { cardStats, compareStat, dealRounds } from '@/battle';
import { DAY_MS } from '@/replay';

const T0 = Date.UTC(2019, 0, 1);
// East along the equator, a fix every day: 0.1° ≈ 11.1 km a day, except day 3→4 when it covers 0.5° (≈ 55.6 km).
const lngs = [0, 0.1, 0.2, 0.3, 0.8, 0.9, 0.8, 0.7];
const track = lngs.map((lng, d) => ({ t: T0 + d * DAY_MS, lat: 0, lng, km: 0 }));
for (let i = 1; i < track.length; i++) track[i].km = track[i - 1].km + Math.abs(lngs[i] - lngs[i - 1]) * 111.19;

test('stats measured from the track up to a day: distance, furthest from start, best single day', () => {
  const s = cardStats(track, T0 + 7 * DAY_MS);
  expect(s.km).toBe(122); // 1.1° of travel in all (it doubles back)
  expect(s.farKm).toBe(100); // 0.9° at its furthest
  expect(s.bestDayKm).toBe(56);
  const early = cardStats(track, T0 + 2 * DAY_MS);
  expect(early).toEqual({ km: 22, farKm: 22, bestDayKm: 11 });
});

test('a silent tag does not make a record day', () => {
  const gappy = track.filter((_, d) => d !== 3 && d !== 4 && d !== 5); // 4 days without a fix
  expect(cardStats(gappy, T0 + 7 * DAY_MS).bestDayKm).toBe(11);
});

test('day one is all zeros', () => {
  expect(cardStats(track, T0)).toEqual({ km: 0, farKm: 0, bestDayKm: 0 });
});

test('higher wins; equal whole kilometres draw', () => {
  const a = { km: 120, farKm: 40, bestDayKm: 9 };
  const b = { km: 80, farKm: 60, bestDayKm: 9 };
  expect(compareStat('km', a, b)).toBe('win');
  expect(compareStat('farKm', a, b)).toBe('lose');
  expect(compareStat('bestDayKm', a, b)).toBe('draw');
});

test('up to five rounds, each of your cards once, wild cards reused only if there are too few', () => {
  const r = dealRounds(['a', 'b', 'c', 'd', 'e', 'f'], ['x', 'y'], () => 0.5);
  expect(r).toHaveLength(5);
  expect(new Set(r.map((p) => p.mine)).size).toBe(5);
  expect(r.every((p) => ['x', 'y'].includes(p.wild))).toBe(true);
  expect(dealRounds(['a', 'b'], ['x', 'y', 'z'], () => 0.5)).toHaveLength(2);
  expect(dealRounds([], ['x'], () => 0.5)).toEqual([]);
  expect(dealRounds(['a'], [], () => 0.5)).toEqual([]);
});
