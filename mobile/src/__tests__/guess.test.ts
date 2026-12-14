import { guessBadges, readyLabel, haversineKm, pickRound, predictionState, starsFor } from '@/guess';
import { DAY_MS } from '@/replay';

const T0 = Date.UTC(2019, 0, 1);
// Heading east along the equator, a fix every day: 1° of longitude ≈ 111 km.
const track = Array.from({ length: 40 }, (_, d) => ({ t: T0 + d * DAY_MS, lat: 0, lng: d * 0.1, km: d * 11.1 }));

test('great-circle distance', () => {
  expect(haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.2, 0);
});

test('stars compare how far off you were with how far the animal really moved', () => {
  const start = { lat: 0, lng: 0 };
  const actual = { lat: 0, lng: 1 }; // moved ~111 km
  expect(starsFor(start, actual, { lat: 0, lng: 1.2 }).stars).toBe(3); // 22 km off
  expect(starsFor(start, actual, { lat: 0, lng: 1.5 }).stars).toBe(2); // 56 km off
  expect(starsFor(start, actual, { lat: 0, lng: 0 }).stars).toBe(1); // 111 km off
  expect(starsFor(start, actual, { lat: 0, lng: -2 }).stars).toBe(0);
  // A slow animal: anything within 5 km of a 1 km move is still a bullseye (20 km floor).
  expect(starsFor(start, { lat: 0, lng: 0.01 }, { lat: 0, lng: 0.05 }).stars).toBe(3);
});

test('a round shows two weeks, then asks about the week after; it needs 21 days without a silence', () => {
  const r = pickRound(track, () => 0)!;
  expect(r.shown[0].t).toBe(T0);
  expect(r.start.t).toBe(T0 + 14 * DAY_MS);
  expect(r.answer.lng).toBeCloseTo(2.1);
  expect(r.week[r.week.length - 1].t).toBe(T0 + 21 * DAY_MS);
  const gappy = track.filter((_, d) => d < 5 || d > 30);
  expect(pickRound(gappy, () => 0)).toBeNull();
  expect(pickRound(track.slice(0, 10), () => 0)).toBeNull();
});

test('a prediction waits until the replay reaches its due day, then can be scored', () => {
  const p = { animalId: 'a', guess: { lat: 0, lng: 0.8 }, startT: T0 + 2 * DAY_MS, dueT: T0 + 9 * DAY_MS, madeAt: 0 };
  expect(predictionState(p, track, T0 + 5 * DAY_MS)).toEqual({ ready: false });
  const done = predictionState(p, track, T0 + 9 * DAY_MS);
  expect(done.ready).toBe(true);
  if (done.ready) {
    expect(done.actual.lng).toBeCloseTo(0.9);
    expect(done.stars).toBe(3);
    expect(done.week.length).toBeGreaterThan(1);
  }
});

test('game badges: first guess, a bullseye, and star totals', () => {
  const b = guessBadges([
    { stars: 1, at: 10 },
    { stars: 3, at: 20 },
  ]);
  const at = Object.fromEntries(b.map((x) => [x.id, x.at]));
  expect(at).toEqual({ first: 10, bullseye: 20, stars25: null, stars100: null });
});

test('the come-back time names the day and the hour the guess is ready from', () => {
  expect(readyLabel(new Date(2026, 11, 21, 14, 32).getTime())).toBe('Monday, Dec 21 after 3 pm');
  expect(readyLabel(new Date(2026, 11, 21, 15, 0).getTime())).toBe('Monday, Dec 21 after 3 pm');
  expect(readyLabel(new Date(2026, 11, 21, 9, 5).getTime())).toBe('Monday, Dec 21 after 10 am');
  expect(readyLabel(new Date(2026, 11, 21, 23, 40).getTime())).toBe('Tuesday, Dec 22 after 12 am');
});
