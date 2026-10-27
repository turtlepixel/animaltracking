import { validateDisplayName } from '@/profile';

test('trims and accepts 1 to 30 characters', () => {
  expect(validateDisplayName('  Ana  ')).toEqual({ ok: true, name: 'Ana' });
  expect(validateDisplayName('a'.repeat(30))).toEqual({ ok: true, name: 'a'.repeat(30) });
});
test('rejects empty names', () => {
  expect(validateDisplayName('   ')).toEqual({ ok: false, error: 'Enter a name.' });
});
test('rejects names over 30 characters', () => {
  expect(validateDisplayName('a'.repeat(31))).toEqual({ ok: false, error: 'Keep it to 30 characters or fewer.' });
});
test('joined label', () => {
  const { joinedLabel } = require('@/profile');
  expect(joinedLabel('2026-07-14T10:00:00Z')).toBe('Joined July 2026');
});
