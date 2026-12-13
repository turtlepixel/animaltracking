import { clampScale, START_SCALE } from '@/cameraMode';

test('the card can be pinched between a small sticker and filling the view, never lost or flipped', () => {
  expect(clampScale(START_SCALE)).toBe(START_SCALE);
  expect(clampScale(0.05)).toBe(0.4);
  expect(clampScale(-1)).toBe(0.4);
  expect(clampScale(9)).toBe(2.5);
  expect(clampScale(NaN)).toBe(START_SCALE);
});
