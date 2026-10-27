import { freeShippingStatus } from '@/freeShipping';

const q = (subtotal: number, shipping: number) => ({ subtotal_cents: subtotal, shipping_cents: shipping, free_shipping_from_cents: 4000 });

test('under the threshold: amount left and progress', () => {
  expect(freeShippingStatus(q(2900, 500))).toEqual({ remainingCents: 1100, fraction: 0.725, unlocked: false });
});
test('at the threshold: unlocked', () => {
  expect(freeShippingStatus(q(4000, 0))).toEqual({ remainingCents: 0, fraction: 1, unlocked: true });
});
test('empty cart shows nothing', () => expect(freeShippingStatus(q(0, 0))).toBeNull());
test('no quote yet shows nothing', () => expect(freeShippingStatus(null)).toBeNull());
