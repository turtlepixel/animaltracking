import { warnGuestBeforeSignIn } from '@/email';

test('a guest with animals is warned before switching accounts', () => {
  expect(warnGuestBeforeSignIn({ mode: 'sign-in', isGuest: true, adoptionCount: 2 })).toBe(true);
});
test('no warning when there is nothing to lose', () => {
  expect(warnGuestBeforeSignIn({ mode: 'sign-in', isGuest: true, adoptionCount: 0 })).toBe(false);
  expect(warnGuestBeforeSignIn({ mode: 'sign-in', isGuest: false, adoptionCount: 3 })).toBe(false);
});
test('linking keeps the animals, so no warning', () => {
  expect(warnGuestBeforeSignIn({ mode: 'link', isGuest: true, adoptionCount: 3 })).toBe(false);
});
