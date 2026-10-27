import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cartReducer, type CartItem } from './cartState';

interface CartState {
  items: CartItem[];
  /** Total units, for the badge. */
  count: number;
  add(item: CartItem): void;
  setQty(productId: string, variant: string | null, qty: number): void;
  remove(productId: string, variant: string | null): void;
  clear(): void;
  /** Swap in a reconciled list (see reconcileCart). */
  replace(items: CartItem[]): void;
}

const STORAGE_KEY = 'wanderwild.cart.v1';

const CartContext = createContext<CartState>({
  items: [],
  count: 0,
  add: () => {},
  setQty: () => {},
  remove: () => {},
  clear: () => {},
  replace: () => {},
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, []);
  const loaded = useRef(false);

  // Read once on mount; storage can fail or be empty — start with an empty cart.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) dispatch({ type: 'load', items: JSON.parse(raw) });
      } catch {
        // empty cart
      } finally {
        loaded.current = true;
      }
    })();
  }, []);

  // Persist every change after the initial load (so we never overwrite it with []).
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  const value = useMemo<CartState>(
    () => ({
      items,
      count: items.reduce((n, l) => n + l.qty, 0),
      add: (item) => dispatch({ type: 'add', item }),
      setQty: (product_id, variant, qty) => dispatch({ type: 'setQty', product_id, variant, qty }),
      remove: (product_id, variant) => dispatch({ type: 'remove', product_id, variant }),
      clear: () => dispatch({ type: 'clear' }),
      replace: (next) => dispatch({ type: 'load', items: next }),
    }),
    [items],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
