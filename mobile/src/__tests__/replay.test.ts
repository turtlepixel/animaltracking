import { DAY_MS, earnedJourneyBadges, replayAt, replayBadges, replayDate, visibleMilestones, withReplayStats } from '@/replay';
import type { Animal } from '@/types';
import type { JourneyMilestone, JourneyPoint } from '@/types';

const T0 = Date.UTC(2019, 4, 1); // tag day of the recorded track
const ADOPTED = Date.UTC(2026, 11, 1, 9); // collected in the app
const pt = (day: number, lat: number, lng: number, km: number): JourneyPoint => ({ t: T0 + day * DAY_MS, lat, lng, km });

// Day 0 → day 2 (moving), then silent from day 2 to day 10, then on to day 12.
const track = [pt(0, 0, 0, 0), pt(1, 0, 1, 60), pt(2, 0, 2, 120), pt(10, 0, 3, 180), pt(12, 0, 4, 1200)];

test('on the collect day the animal is where it was tagged, day 1', () => {
  const r = replayAt(track, ADOPTED, ADOPTED)!;
  expect(r.day).toBe(1);
  expect(r.position).toEqual({ lat: 0, lng: 0 });
  expect(r.km).toBe(0);
  expect(r.complete).toBe(false);
  expect(r.totalDays).toBe(13);
});

test('half a day later it is halfway along the first leg, and the path ends there', () => {
  const r = replayAt(track, ADOPTED, ADOPTED + DAY_MS / 2)!;
  expect(r.position.lng).toBeCloseTo(0.5);
  expect(r.km).toBeCloseTo(30);
  expect(r.path.map((p) => p.lng)).toEqual([0, 0.5]);
  expect(r.silent).toBe(false);
});

test('inside a long silence it waits at the last fix, says no signal, and draws no line across the gap', () => {
  const r = replayAt(track, ADOPTED, ADOPTED + 5 * DAY_MS)!;
  expect(r.silent).toBe(true);
  expect(r.position).toEqual({ lat: 0, lng: 2 });
  expect(r.km).toBe(120);
  expect(r.path.map((p) => p.lng)).toEqual([0, 1, 2]);
  expect(r.day).toBe(6);
});

test('after the last point the journey is complete and stays at the end', () => {
  const r = replayAt(track, ADOPTED, ADOPTED + 400 * DAY_MS)!;
  expect(r.complete).toBe(true);
  expect(r.position).toEqual({ lat: 0, lng: 4 });
  expect(r.km).toBe(1200);
  expect(r.day).toBe(13);
});

test('a collect date in the future is treated as day 1, and empty tracks give nothing', () => {
  expect(replayAt(track, ADOPTED, ADOPTED - 3 * DAY_MS)!.day).toBe(1);
  expect(replayAt([], ADOPTED, ADOPTED)).toBeNull();
  const one = replayAt([pt(0, 5, 5, 0)], ADOPTED, ADOPTED + DAY_MS)!;
  expect(one.position).toEqual({ lat: 5, lng: 5 });
  expect(one.complete).toBe(true);
});

test('a recorded moment happens on its replay date', () => {
  expect(replayDate(T0 + 3 * DAY_MS, track, ADOPTED)).toBe(ADOPTED + 3 * DAY_MS);
});

const ms = (day: number, title: string): JourneyMilestone => ({
  day,
  t: T0 + day * DAY_MS,
  title,
  description: null,
  place: null,
  km: 0,
  image_url: null,
  credit: null,
});

test('spoiler milestones stay hidden until the journey is complete; others appear once reached', () => {
  const list = [
    ms(0, 'Tagged'),
    ms(1, 'Fastest stretch'),
    ms(2, 'Halfway point'),
    ms(11, 'Furthest from home — 900 km away'),
    ms(12, 'Last recorded position'),
  ];
  const early = replayAt(track, ADOPTED, ADOPTED + 3 * DAY_MS)!;
  expect(visibleMilestones(list, early).map((m) => m.title)).toEqual(['Tagged']);
  const done = replayAt(track, ADOPTED, ADOPTED + 20 * DAY_MS)!;
  expect(visibleMilestones(list, done)).toHaveLength(5);
});

test('replay badges are reached on the right replay dates; km badges need a long enough track', () => {
  const b = replayBadges(track, ADOPTED, ADOPTED + 11 * DAY_MS);
  const byId = Object.fromEntries(b.map((x) => [x.id, x.at]));
  expect(byId.week).toBe(ADOPTED + 7 * DAY_MS);
  expect(byId.km100).toBeCloseTo(ADOPTED + (100 / 60) * DAY_MS, -3);
  expect(byId.km1000).toBeNull(); // reached on day ~11.6, not yet
  expect(byId.complete).toBeNull();
  // Each badge also carries the date it will be reached, for notifications.
  expect(b.find((x) => x.id === 'complete')!.due).toBe(ADOPTED + 12 * DAY_MS);
  const short = replayBadges([pt(0, 0, 0, 0), pt(1, 0, 1, 50)], ADOPTED, ADOPTED);
  expect(short.map((x) => x.id)).toEqual(['complete']);
});

test('an owned animal shows the distance and days so far, not the whole record', () => {
  const animal = { id: 'a', name: 'Tortuga', total_km: 1200, total_days: 13 } as Animal;
  const r = replayAt(track, ADOPTED, ADOPTED + 5 * DAY_MS)!;
  expect(withReplayStats(animal, r)).toMatchObject({ name: 'Tortuga', total_km: 120, total_days: 6 });
});

test('until its replay is known, an owned animal shows a fresh start, never the whole record', () => {
  expect(withReplayStats({ total_km: 14229, total_days: 900 }, null)).toEqual({ total_km: 0, total_days: 1 });
});

test('a track thinned to a fix every 10 days is not "no signal" between fixes; a gap far longer than its usual spacing is', () => {
  const T = Date.UTC(2020, 0, 1);
  const sparse = [0, 10, 20, 30, 140, 150].map((d, i) => ({ t: T + d * DAY_MS, lat: 0, lng: i, km: i * 100 }));
  const mid = replayAt(sparse, T, T + 15 * DAY_MS)!;
  expect(mid.silent).toBe(false);
  expect(mid.position.lng).toBeCloseTo(1.5);
  expect(replayAt(sparse, T, T + 80 * DAY_MS)!.silent).toBe(true);
});

test('a new day starts at midnight: collected late in the evening, the next morning is day 2', () => {
  const lateEvening = new Date(2026, 11, 1, 23, 0, 0).getTime();
  const nextMorning = new Date(2026, 11, 2, 8, 0, 0).getTime();
  expect(replayAt(track, lateEvening, nextMorning)!.day).toBe(2);
  expect(replayAt(track, lateEvening, lateEvening + 30 * 60 * 1000)!.day).toBe(1);
});

test('journey badges for a habitat page: earned ones only, newest first, with whose they are', () => {
  const tortuga = { animalId: 'a', name: 'Tortuga', points: track, adoptedAt: ADOPTED };
  const later = { animalId: 'b', name: 'Kai', points: track, adoptedAt: ADOPTED + DAY_MS };
  const got = earnedJourneyBadges([tortuga, later], ADOPTED + 3 * DAY_MS);
  expect(got.map((b) => `${b.name}: ${b.title}`)).toEqual(['Kai: 100 km together', 'Tortuga: 100 km together']);
  expect(got[0].key).toBe('b:km100');
});
