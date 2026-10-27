import { formatClaimCode } from '@/claimCode';

test('groups in fours, uppercased', () => {
  expect(formatClaimCode('abcd')).toBe('ABCD');
  expect(formatClaimCode('wndr8k4t')).toBe('WNDR-8K4T');
});
test('fits the 10-character codes the server issues', () => {
  expect(formatClaimCode('ABCDEFGHJK')).toBe('ABCD-EFGH-JK');
});
test('fits 9-character test codes', () => expect(formatClaimCode('tortoise1')).toBe('TORT-OISE-1'));
test('strips junk and caps at 12 characters', () => {
  expect(formatClaimCode(' ab-cd ef!gh jk mn pq')).toBe('ABCD-EFGH-JKMN');
});
