// Shipping rule, kept free of Deno APIs so it can be unit-tested under node.
// ASSUMPTION — free shipping from EUR 40 is a placeholder to confirm.
export const FREE_SHIPPING_FROM_CENTS = 4000;

/** Flat shipping for physical carts under the free threshold; digital ships free. */
export function shippingCents(hasPhysical: boolean, subtotalCents: number, flatCents: number): number {
  return hasPhysical && subtotalCents < FREE_SHIPPING_FROM_CENTS ? flatCents : 0;
}
