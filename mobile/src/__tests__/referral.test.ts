import { inviteMessage, parseInviteCode, referralSlots } from '@/referral';

test('slots', () => {
  expect(referralSlots(2)).toEqual([true, true, false, false, false]);
  expect(referralSlots(9)).toEqual([true, true, true, true, true]);
  expect(referralSlots(-1)).toEqual([false, false, false, false, false]);
});
test('parse', () => {
  expect(parseInviteCode(' ab12-cd34 ')).toBe('AB12CD34');
  expect(parseInviteCode('wanderling://invite/ab12cd34')).toBe('AB12CD34');
  expect(parseInviteCode('abc')).toBeNull();
  expect(parseInviteCode('')).toBeNull();
});
test('message contains the code', () => expect(inviteMessage('AB12CD34')).toContain('AB12CD34'));
