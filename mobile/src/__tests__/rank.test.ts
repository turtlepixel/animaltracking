import { RANKS, rangerRank } from '../rank';

test('starts as a Junior Ranger with the first rank three relics away', () => {
  const r = rangerRank(0);
  expect(r.rank.title).toBe('Junior Ranger');
  expect(r.next?.title).toBe('Trail Ranger');
  expect(r.toNext).toBe(3);
  expect(r.progress).toBe(0);
});

test('reaching a threshold moves up exactly then', () => {
  expect(rangerRank(2).rank.title).toBe('Junior Ranger');
  expect(rangerRank(3).rank.title).toBe('Trail Ranger');
  expect(rangerRank(7).rank.title).toBe('Trail Ranger');
  expect(rangerRank(8).rank.title).toBe('Field Ranger');
});

test('progress runs from this rank to the next', () => {
  const r = rangerRank(10); // Field (8) to Senior (14)
  expect(r.toNext).toBe(4);
  expect(r.progress).toBeCloseTo(2 / 6);
});

test('the top rank is the end of the road, even with every relic', () => {
  const r = rangerRank(24);
  expect(r.rank.title).toBe('Chief Ranger');
  expect(r.next).toBeNull();
  expect(r.toNext).toBe(0);
  expect(r.progress).toBe(1);
});

test('ranks are in order and the top one is reachable with 24 relics', () => {
  const needs = RANKS.map((r) => r.relics);
  expect(needs).toEqual([...needs].sort((a, b) => a - b));
  expect(needs[needs.length - 1]).toBeLessThanOrEqual(24);
});

test('nonsense input is treated as zero', () => {
  expect(rangerRank(-2).rank.title).toBe('Junior Ranger');
});
