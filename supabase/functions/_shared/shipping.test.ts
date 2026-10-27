// Run: node --experimental-strip-types --test supabase/functions/_shared/shipping.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREE_SHIPPING_FROM_CENTS, shippingCents } from './shipping.ts';

test('physical cart under the threshold pays flat shipping', () => {
  assert.equal(shippingCents(true, 2900, 500), 500);
  assert.equal(shippingCents(true, FREE_SHIPPING_FROM_CENTS - 1, 500), 500);
});

test('physical cart at or over the threshold ships free', () => {
  assert.equal(shippingCents(true, FREE_SHIPPING_FROM_CENTS, 500), 0);
  assert.equal(shippingCents(true, 5800, 500), 0);
});

test('digital-only cart never pays shipping', () => {
  assert.equal(shippingCents(false, 100, 500), 0);
});

test('threshold is EUR 40', () => assert.equal(FREE_SHIPPING_FROM_CENTS, 4000));
