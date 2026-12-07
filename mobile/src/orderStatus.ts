import type { ChipTone } from './components/Chip';
import type { OrderStatus } from './types';

/** How each order status is labelled and coloured in My orders and on an order. */
export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: ChipTone }> = {
  pending: { label: 'Payment pending', tone: 'savanna' },
  paid: { label: 'Paid', tone: 'coral' },
  fulfilled: { label: 'Shipped', tone: 'ocean' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

/**
 * Where an order is on the way to you: 0 paid, 1 shipped, 2 delivered and
 * ready to scan. Delivery isn't tracked, so a shipped order stops at 1; null
 * for orders that aren't moving (pending payment, cancelled).
 */
export function orderStep(status: OrderStatus): number | null {
  if (status === 'paid') return 0;
  if (status === 'fulfilled') return 1;
  return null;
}
