import { routeSketchPath } from '@/routeSketch';

const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test('needs at least two points', () => {
  expect(routeSketchPath([], 100, 50)).toBeNull();
  expect(routeSketchPath([{ lat: 1, lng: 1 }], 100, 50)).toBeNull();
});

test('stays inside the box with padding', () => {
  const d = routeSketchPath(
    [
      { lat: 10, lng: -40 },
      { lat: 30, lng: -10 },
      { lat: 20, lng: 5 },
    ],
    200,
    60,
    6,
  )!;
  expect(d.startsWith('M')).toBe(true);
  const v = nums(d);
  for (let i = 0; i < v.length; i += 2) {
    expect(v[i]).toBeGreaterThanOrEqual(6);
    expect(v[i]).toBeLessThanOrEqual(194);
    expect(v[i + 1]).toBeGreaterThanOrEqual(6);
    expect(v[i + 1]).toBeLessThanOrEqual(54);
  }
});

test('north is up', () => {
  const v = nums(
    routeSketchPath(
      [
        { lat: 0, lng: 0 },
        { lat: 10, lng: 0 },
      ],
      100,
      100,
    )!,
  );
  expect(v[3]).toBeLessThan(v[1]);
});

test('a route across the 180° line stays short instead of spanning the map', () => {
  const v = nums(
    routeSketchPath(
      [
        { lat: 0, lng: 178 },
        { lat: 0, lng: -178 },
        { lat: 1, lng: -176 },
      ],
      200,
      60,
    )!,
  );
  // Unwrapped, the three points are 2° then 2° apart: evenly spaced left to right.
  expect(v[0]).toBeLessThan(v[2]);
  expect(v[2]).toBeLessThan(v[4]);
});
