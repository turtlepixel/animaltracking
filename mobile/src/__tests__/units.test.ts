import { formatDays, formatDistance, formatSpeed } from '@/units';

test('metric distance', () => {
  expect(formatDistance(5771.5, 'metric')).toBe('5,772 km');
  expect(formatDistance(25, 'metric')).toBe('25.0 km');
});
test('imperial distance', () => expect(formatDistance(5771.5, 'imperial')).toBe('3,586 mi'));
test('speed', () => {
  expect(formatSpeed(1, 'metric')).toBe('1.0 km/h');
  expect(formatSpeed(1, 'imperial')).toBe('0.6 mph');
});
test('one day is singular', () => {
  expect(formatDays(1)).toBe('1 day');
  expect(formatDays(0)).toBe('0 days');
  expect(formatDays(1310)).toBe('1,310 days');
});
test('non-finite input', () => {
  expect(formatDistance(NaN, 'metric')).toBe('—');
  expect(formatSpeed(Infinity, 'imperial')).toBe('—');
});
