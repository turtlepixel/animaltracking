import { toneColors } from '../components/learn/tone';
import { colors, habitat } from '../theme';

test('a habitat tone uses that habitat colours', () => {
  expect(toneColors('ocean')).toBe(habitat.ocean);
});

test('coral and gold are the accent sets', () => {
  expect(toneColors('coral').main).toBe(colors.primary);
  expect(toneColors('gold').main).toBe(colors.gold);
});

test('an unknown tone falls back to gold instead of crashing', () => {
  expect(toneColors('purple').main).toBe(colors.gold);
});
