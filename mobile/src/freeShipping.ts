import type { CartQuote } from './api';

// Free-shipping progress for the cart bar, computed from the server quote.
export interface FreeShippingStatus {
  remainingCents: number;
  /** 0..1 toward the threshold. */
  fraction: number;
  unlocked: boolean;
}

export function freeShippingStatus(
  quote: Pick<CartQuote, 'subtotal_cents' | 'shipping_cents' | 'free_shipping_from_cents'> | null,
): FreeShippingStatus | null {
  if (!quote || quote.subtotal_cents <= 0 || quote.free_shipping_from_cents <= 0) return null;
  const remainingCents = Math.max(0, quote.free_shipping_from_cents - quote.subtotal_cents);
  return {
    remainingCents,
    fraction: Math.min(1, quote.subtotal_cents / quote.free_shipping_from_cents),
    unlocked: remainingCents === 0,
  };
}
