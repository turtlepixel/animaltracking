import { planNotifications } from '@/notifyPlan';
import { DAY_MS } from '@/replay';

const T0 = Date.UTC(2019, 0, 1);
// A fix every day for 200 days, 20 km a day: 100 km on day 5, 1,000 km on day 50.
const points = Array.from({ length: 201 }, (_, d) => ({ t: T0 + d * DAY_MS, lat: 0, lng: d / 10, km: d * 20 }));
const ADOPTED = new Date(2026, 11, 1, 9, 0, 0).getTime(); // local 09:00
const animal = (id: string, notify = true, adoptedAt = ADOPTED) => ({
  animalId: id,
  name: id === 'a' ? 'Tortuga' : 'Kai',
  notify,
  adoptedAt,
  points,
});

test('upcoming badges become notices at 5 pm local on the day they are reached, newest-first never', () => {
  const plan = planNotifications([animal('a')], ADOPTED);
  expect(plan.map((p) => p.id)).toEqual(['a:km100', 'a:week', 'a:km1000', 'a:complete']);
  for (const p of plan) expect(new Date(p.at).getHours()).toBe(17);
  expect(new Date(plan[0].at).getDate()).toBe(new Date(ADOPTED + 5 * DAY_MS).getDate());
  expect(plan[0]).toMatchObject({ title: 'Tortuga has travelled 100 km!', url: '/journey/a' });
});

test('animals with the bell off get nothing, and reached badges are not announced again', () => {
  expect(planNotifications([animal('a', false)], ADOPTED)).toEqual([]);
  const later = planNotifications([animal('a')], ADOPTED + 10 * DAY_MS);
  expect(later.map((p) => p.id)).toEqual(['a:km1000', 'a:complete']);
});

test('never more than two in any seven days, across all animals', () => {
  const plan = planNotifications([animal('a'), animal('b')], ADOPTED);
  const times = plan.map((p) => p.at).sort((x, y) => x - y);
  for (let i = 2; i < times.length; i++) expect(times[i] - times[i - 2]).toBeGreaterThanOrEqual(7 * DAY_MS);
  expect(plan.map((p) => p.id)).toContain('a:km100');
});

test('notices already shown in the last seven days count toward the two-a-week limit', () => {
  const shown = [ADOPTED + 4 * DAY_MS, ADOPTED + 4.5 * DAY_MS];
  const plan = planNotifications([animal('a')], ADOPTED + 4.6 * DAY_MS, shown);
  expect(plan.every((p) => p.at - shown[1] >= 7 * DAY_MS || p.at - shown[0] >= 7 * DAY_MS)).toBe(true);
  expect(plan[0].at).toBeGreaterThanOrEqual(shown[0] + 7 * DAY_MS);
});

test('a notice due after 5 pm moves to 5 pm the next day, even across a clock change', () => {
  const tz = process.env.TZ;
  process.env.TZ = 'Europe/Berlin'; // clocks go forward on 28 March 2027
  try {
    // 100 km is reached on day 5: 27 March 2027 at 18:00, after that day's 5 pm.
    const adopted = new Date(2027, 2, 22, 18, 0, 0).getTime();
    const km100 = planNotifications([animal('a', true, adopted)], adopted).find((p) => p.id === 'a:km100')!;
    expect(new Date(km100.at).getDate()).toBe(28);
    expect(new Date(km100.at).getHours()).toBe(17);
  } finally {
    process.env.TZ = tz;
  }
});
