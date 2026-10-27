// species_ids is jsonb: the containment filter must send a JSON array, not a
// Postgres array literal (which Postgres rejects as invalid JSON).
const calls: { method: string; args: unknown[] }[] = [];
const builder: Record<string, (...a: unknown[]) => unknown> = {};
for (const m of ['select', 'contains', 'limit', 'filter']) {
  builder[m] = (...args: unknown[]) => {
    calls.push({ method: m, args });
    return builder;
  };
}
builder.maybeSingle = async () => ({ data: null, error: null });

jest.mock('@/supabase', () => ({ supabase: { from: () => builder } }));

import { getPartnerForSpecies } from '@/api';

test('getPartnerForSpecies filters jsonb species_ids with a JSON array', async () => {
  await getPartnerForSpecies('11111111-1111-4111-8111-111111111111');
  const c = calls.find((x) => x.method === 'contains' || x.method === 'filter');
  expect(c).toBeDefined();
  const value = c!.args[c!.args.length - 1];
  expect(value).toBe('["11111111-1111-4111-8111-111111111111"]');
});
