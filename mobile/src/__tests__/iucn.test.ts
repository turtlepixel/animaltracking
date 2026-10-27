import { normalizeIucn } from '@/iucn';

test('iucn', () => {
  expect(normalizeIucn('cr')).toBe('CR');
  expect(normalizeIucn('Least Concern')).toBe('LC');
  expect(normalizeIucn(null)).toBe('NE');
  expect(normalizeIucn('???')).toBe('NE');
});
