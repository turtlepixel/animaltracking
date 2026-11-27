import { buildStops, nearestByTime } from '../stops';
import type { JourneyMilestone, JourneyPoint } from '../types';

const DAY = 86_400_000;
const pt = (day: number, km: number, lng = day, lat = -day): JourneyPoint => ({ t: day * DAY, km, lng, lat });
const ms = (day: number, title: string, km = 0): JourneyMilestone => ({
  day,
  t: day * DAY,
  title,
  description: null,
  place: null,
  km,
  image_url: null,
  credit: null,
});

const track = [pt(0, 0), pt(10, 100), pt(20, 250), pt(30, 300), pt(40, 900)];

describe('buildStops', () => {
  it('numbers stops 1..N in time order, whatever order they arrive in', () => {
    const stops = buildStops(track, [ms(30, 'C'), ms(0, 'A'), ms(10, 'B')]);
    expect(stops.map((s) => [s.n, s.title])).toEqual([
      [1, 'A'],
      [2, 'B'],
      [3, 'C'],
    ]);
  });

  it('anchors each stop to the track point nearest in time', () => {
    const [s] = buildStops(track, [ms(21, 'near day 20')]);
    expect([s.lng, s.lat]).toEqual([20, -20]);
  });

  it('measures distance and days only between consecutive stops', () => {
    const stops = buildStops(track, [ms(10, 'B'), ms(30, 'C'), ms(40, 'D')]);
    expect(stops.map((s) => s.kmFromPrev)).toEqual([null, 200, 600]);
    expect(stops.map((s) => s.daysFromPrev)).toEqual([null, 20, 10]);
  });

  it('falls back to the milestone km when there is no track', () => {
    const stops = buildStops([], [ms(1, 'A', 5), ms(3, 'B', 47)]);
    expect(stops[1].kmFromPrev).toBe(42);
    expect(stops[1].lng).toBeNull();
  });

  it('returns nothing without milestones', () => {
    expect(buildStops(track, [])).toEqual([]);
  });
});

describe('nearestByTime', () => {
  it('is null for an empty track', () => {
    expect(nearestByTime([], 5)).toBeNull();
  });
});
