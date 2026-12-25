import { computeTrackStats } from '@/trackStats';

const p = (h: number, km: number) => ({ t: h * 3_600_000, lat: 0, lng: 0, km });

test('four stats', () => {
  expect(computeTrackStats([p(0, 0), p(5000, 5746.5), p(5062.5, 5771.5)])).toEqual({
    kmSinceLast: 25,
    totalKm: 5771.5,
    kmhSinceLast: 0.4,
    kmhSinceRelease: 5771.5 / 5062.5,
  });
});
test('fewer than two points', () => {
  expect(computeTrackStats([])).toBeNull();
  expect(computeTrackStats([p(0, 0)])).toBeNull();
});
test('zero elapsed time', () => expect(computeTrackStats([p(1, 0), p(1, 3)])?.kmhSinceLast).toBeNull());
