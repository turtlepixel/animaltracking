// Pure cart logic. The cart holds only what to buy — never prices. Totals
// always come from the server quote (quote-cart) or checkout.

export interface CartItem {
  product_id: string;
  variant: string | null;
  qty: number;
}

export const MAX_QTY = 10;

export type CartAction =
  | { type: 'add'; item: CartItem }
  | { type: 'setQty'; product_id: string; variant: string | null; qty: number }
  | { type: 'remove'; product_id: string; variant: string | null }
  | { type: 'clear' }
  | { type: 'load'; items: CartItem[] };

const same = (a: { product_id: string; variant: string | null }, b: { product_id: string; variant: string | null }) =>
  a.product_id === b.product_id && (a.variant ?? null) === (b.variant ?? null);

const clampQty = (n: number) => Math.max(0, Math.min(MAX_QTY, Math.floor(Number.isFinite(n) ? n : 0)));

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'add': {
      const existing = state.find((l) => same(l, action.item));
      if (!existing) {
        const qty = clampQty(action.item.qty);
        return qty > 0 ? [...state, { ...action.item, variant: action.item.variant ?? null, qty }] : state;
      }
      return state.map((l) => (l === existing ? { ...l, qty: clampQty(l.qty + action.item.qty) } : l));
    }
    case 'setQty': {
      const qty = clampQty(action.qty);
      if (qty === 0) return state.filter((l) => !same(l, action));
      return state.map((l) => (same(l, action) ? { ...l, qty } : l));
    }
    case 'remove':
      return state.filter((l) => !same(l, action));
    case 'clear':
      return [];
    case 'load':
      // Stored carts may be stale or hand-edited: keep only well-formed lines.
      return action.items
        .filter((l) => l && typeof l.product_id === 'string')
        .reduce<CartItem[]>(
          (acc, l) => cartReducer(acc, { type: 'add', item: { product_id: l.product_id, variant: l.variant ?? null, qty: l.qty } }),
          [],
        );
  }
}

/**
 * Drop lines the server can no longer sell: products that are unknown or
 * inactive, and single lines whose colour is no longer offered.
 */
export function reconcileCart(
  items: CartItem[],
  invalidProductIds: string[],
  invalidLines: { product_id: string; variant: string | null }[] = [],
): { items: CartItem[]; removed: number } {
  const bad = new Set(invalidProductIds);
  const kept = items.filter((l) => !bad.has(l.product_id) && !invalidLines.some((x) => same(x, l)));
  return { items: kept, removed: items.length - kept.length };
}
