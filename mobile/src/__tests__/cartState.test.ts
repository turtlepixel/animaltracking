import { cartReducer, reconcileCart } from '@/cartState';

const a = { product_id: 'p1', variant: 'Blue', qty: 1 };

test('add merges same product and variant, capped', () => {
  const s = cartReducer(cartReducer([], { type: 'add', item: a }), { type: 'add', item: { ...a, qty: 12 } });
  expect(s).toEqual([{ ...a, qty: 10 }]);
});
test('different variant is a new line', () => {
  expect(cartReducer([a], { type: 'add', item: { ...a, variant: 'Red' } })).toHaveLength(2);
});
test('qty 0 removes the line', () => {
  expect(cartReducer([a], { type: 'setQty', product_id: 'p1', variant: 'Blue', qty: 0 })).toEqual([]);
});
test('reconcile drops deactivated products', () => {
  expect(reconcileCart([a, { product_id: 'p2', variant: null, qty: 2 }], ['p2'])).toEqual({ items: [a], removed: 1 });
});
test('reconcile drops a line whose colour is no longer offered, keeping other colours', () => {
  const red = { ...a, variant: 'Red' };
  expect(reconcileCart([a, red], [], [{ product_id: 'p1', variant: 'Red' }])).toEqual({ items: [a], removed: 1 });
});
