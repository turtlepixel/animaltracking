// Run: node --experimental-strip-types --test supabase/functions/_shared/lines.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { variantIsValid } from './lines.ts';

test('a product with colours needs one of them', () => {
  assert.equal(variantIsValid(['Blue', 'Red'], 'Blue'), true);
  assert.equal(variantIsValid(['Blue', 'Red'], 'Green'), false); // removed colour in a saved cart
  assert.equal(variantIsValid(['Blue', 'Red'], null), false);
});

test('a product without colours takes no variant', () => {
  assert.equal(variantIsValid([], null), true);
  assert.equal(variantIsValid(null, null), true);
  assert.equal(variantIsValid([], 'Blue'), false);
});
