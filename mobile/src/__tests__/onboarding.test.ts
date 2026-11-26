jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { startRoute } from '@/onboarding';

test('first run shows the welcome', () => {
  expect(startRoute({ onboarded: false, hasAnimals: false })).toBe('welcome');
});
test('after the welcome, open straight to the cards', () => {
  expect(startRoute({ onboarded: true, hasAnimals: false })).toBe('cards');
});
test('installs from before the flag existed count as onboarded once they have animals', () => {
  expect(startRoute({ onboarded: false, hasAnimals: true })).toBe('cards');
});
