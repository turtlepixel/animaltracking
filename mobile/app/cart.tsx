import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProducts, quoteCart, type CartQuote } from '@/api';
import { useCart } from '@/cart';
import { MAX_QTY, reconcileCart } from '@/cartState';
import { Button } from '@/components/Button';
import { Confetti } from '@/components/Confetti';
import { QtyStepper } from '@/components/QtyStepper';
import { money } from '@/format';
import { freeShippingStatus } from '@/freeShipping';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { Dialog } from '@/dialog';
import { colors, font, radius } from '@/theme';
import type { Product } from '@/types';

const QUOTE_DEBOUNCE_MS = 300;

export default function Cart() {
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [burst, setBurst] = useState(0);
  const wasUnlocked = useRef<boolean | null>(null);

  useEffect(() => {
    getProducts()
      .then((all) => setProducts(all.filter((p) => p.type !== 'digital')))
      .catch(() => {});
  }, []);

  // Quote 300 ms after the last change; drop lines the server says are gone.
  const cartKey = JSON.stringify(cart.items);
  useEffect(() => {
    if (cart.items.length === 0) {
      setQuote(null);
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      quoteCart(cart.items)
        .then((q) => {
          if (!active) return;
          setQuoteError('');
          if (q.invalid_product_ids.length > 0 || (q.invalid_lines?.length ?? 0) > 0) {
            const { items, removed } = reconcileCart(cart.items, q.invalid_product_ids, q.invalid_lines);
            cart.replace(items);
            Dialog.alert('Cart updated', `${removed} item${removed === 1 ? ' is' : 's are'} no longer available and ${removed === 1 ? 'was' : 'were'} removed.`);
            return;
          }
          setQuote(q);
        })
        .catch((e) => active && setQuoteError(e instanceof Error ? e.message : 'Could not price your cart.'));
    }, QUOTE_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);

  const ship = freeShippingStatus(cart.items.length ? quote : null);

  // Confetti only when crossing the threshold here, not on opening an already-free cart.
  useEffect(() => {
    if (!ship) return;
    if (wasUnlocked.current === false && ship.unlocked) setBurst((n) => n + 1);
    wasUnlocked.current = ship.unlocked;
  }, [ship?.unlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const suggestions = useMemo(
    () => products.filter((p) => !cart.items.some((l) => l.product_id === p.id)).slice(0, 6),
    [products, cart.items],
  );
  const currency = quote?.currency ?? 'EUR';

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.h1}>My Cart</Text>
          <Text style={styles.count}>
            {cart.count} item{cart.count === 1 ? '' : 's'}
          </Text>
        </View>
        <Pressable style={styles.close} onPress={() => router.back()} accessibilityLabel="Close">
          <Icon name="close" size={18} color={colors.ink} />
        </Pressable>
      </View>

      {cart.items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Button label="Browse the shop" onPress={() => router.replace('/shop')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 22, gap: 14, paddingBottom: 24 }}>
            {ship ? (
              <View style={styles.shipBox}>
                <Text style={styles.shipText}>
                  {ship.unlocked ? "You've unlocked free shipping!" : `You're ${money(ship.remainingCents, currency)} away from free shipping!`}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.trackFill, { width: `${Math.round(ship.fraction * 100)}%` }]} />
                </View>
                {burst > 0 ? <Confetti key={burst} /> : null}
              </View>
            ) : null}

            {cart.items.map((l) => {
              const p = byId.get(l.product_id);
              const image = p?.swatches?.find((s) => s.name === l.variant)?.image ?? p?.images?.[0];
              return (
                <View key={`${l.product_id}-${l.variant ?? ''}`} style={styles.line}>
                  <View style={styles.thumb}>{image ? <FadeImage source={{ uri: image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}</View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.lineTitle} numberOfLines={2}>
                      {p?.title ?? 'Item'}
                    </Text>
                    {l.variant ? <Text style={styles.lineSub}>{l.variant}</Text> : null}
                    <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                      <QtyStepper value={l.qty} max={MAX_QTY} onChange={(n) => cart.setQty(l.product_id, l.variant, n)} />
                    </View>
                  </View>
                </View>
              );
            })}

            {suggestions.length > 0 ? (
              <View style={{ gap: 10, marginTop: 6 }}>
                <Text style={styles.h2}>You might also like</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {suggestions.map((p) => (
                    <View key={p.id} style={styles.suggest}>
                      <View style={styles.suggestImg}>
                        {p.images?.[0] ? <FadeImage source={{ uri: p.images[0] }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
                      </View>
                      <Text style={styles.suggestTitle} numberOfLines={2}>
                        {p.title}
                      </Text>
                      <Text style={styles.suggestPrice}>{money(p.price_cents, p.currency)}</Text>
                      {/* A product with colours needs a pick first, so it opens its page. */}
                      <Pressable
                        style={styles.addBtn}
                        onPress={() => (p.variants.length > 0 ? router.push(`/product/${p.id}`) : cart.add({ product_id: p.id, variant: null, qty: 1 }))}
                      >
                        <Text style={styles.addText}>{p.variants.length > 0 ? 'View' : 'Add'}</Text>
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.subRow}>
              <Text style={styles.subLabel}>Subtotal</Text>
              <Text style={styles.subValue}>{quote ? money(quote.subtotal_cents, currency) : '…'}</Text>
            </View>
            {quoteError ? <Text style={styles.error}>{quoteError}</Text> : null}
            <Button label="Checkout" disabled={!quote} onPress={() => router.push('/checkout')} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 22 },
  h1: { fontFamily: font.display, fontSize: 28, color: colors.ink },
  count: { fontFamily: font.bold, fontSize: 13, color: colors.muted, marginTop: 2 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: font.extrabold, fontSize: 16, color: colors.ink },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: font.black, fontSize: 22, color: colors.ink },
  shipBox: { borderRadius: radius.lg, backgroundColor: colors.forest, padding: 16, gap: 10 },
  shipText: { fontFamily: font.black, fontSize: 14.5, color: colors.onDark, textAlign: 'center' },
  track: { height: 10, borderRadius: 999, backgroundColor: 'rgba(255,246,234,0.18)', overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 999, backgroundColor: colors.gold },
  line: { flexDirection: 'row', gap: 14, borderRadius: radius.lg, backgroundColor: colors.card, padding: 12 },
  thumb: { width: 84, height: 84, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sandDim },
  lineTitle: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  lineSub: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted },
  h2: { fontFamily: font.black, fontSize: 18, color: colors.ink },
  suggest: { width: 140, borderRadius: radius.md, backgroundColor: colors.card, padding: 10, gap: 4 },
  suggestImg: { height: 100, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.sandDim },
  suggestTitle: { fontFamily: font.extrabold, fontSize: 13, color: colors.ink, minHeight: 34 },
  suggestPrice: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted },
  addBtn: { marginTop: 4, borderRadius: radius.pill, backgroundColor: colors.primary, paddingVertical: 7, alignItems: 'center' },
  addText: { fontFamily: font.black, fontSize: 13, color: colors.onDark },
  bar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: 'rgba(27,42,65,0.08)', paddingHorizontal: 22, paddingTop: 14, gap: 10 },
  subRow: { flexDirection: 'row', justifyContent: 'space-between' },
  subLabel: { fontFamily: font.extrabold, fontSize: 15, color: colors.inkSoft },
  subValue: { fontFamily: font.black, fontSize: 17, color: colors.ink },
  error: { fontFamily: font.bold, fontSize: 12.5, color: colors.terracotta, textAlign: 'center' },
});
