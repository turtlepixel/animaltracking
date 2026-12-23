// Shoppers without a connection must read a sentence, not "Network request failed".
jest.mock('@/supabase', () => ({ supabase: {} }));

import { quoteCart } from '@/api';

test('a dropped connection reads as something you can act on', async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
  await expect(quoteCart([])).rejects.toThrow('Check your connection and try again.');
});
