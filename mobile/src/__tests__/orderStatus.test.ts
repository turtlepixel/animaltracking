import { ORDER_STATUS, orderStep } from '../orderStatus';

test('a paid order is at the first step and a shipped one at the second', () => {
  expect(orderStep('paid')).toBe(0);
  expect(orderStep('fulfilled')).toBe(1);
});

test('orders that are not on their way have no step', () => {
  expect(orderStep('pending')).toBeNull();
  expect(orderStep('cancelled')).toBeNull();
});

test('every status has a label', () => {
  expect(Object.values(ORDER_STATUS).every((s) => s.label.length > 0)).toBe(true);
});
