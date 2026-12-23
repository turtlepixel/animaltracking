import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProducts, quoteCart, type CartQuote } from '@/api';
import { useCart } from '@/cart';
import { MAX_QTY, reconcileCart } from '@/cartState';
import { Button } from '@/components/Button';
import { Confetti } from '@/components/Confetti';
import { ProgressBar } from '@/components/ProgressBar';
import { QtyStepper } from '@/components/QtyStepper';
import { RoundButton } from '@/components/RoundButton';
import { money } from '@/format';
import { freeShippingStatus } from '@/freeShipping';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { Dialog } from '@/dialog';
import { colors, font, habitat, line } from '@/theme';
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
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Your cart</Text>
        {cart.count > 0 ? <Text style={styles.count}>{cart.count}</Text> : null}
        <View style={{ flex: 1 }} />
        <RoundButton icon="close" accessibilityLabel="Close" onPress={() => router.back()} />
      </View>

      {cart.items.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="cart" size={34} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>Every keepsake comes with a real wild animal to follow.</Text>
          <Button label="Browse the shop" onPress={() => router.replace('/shop')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 24 }}>
            {ship ? (
              <View style={styles.shipBox}>
                <View style={styles.shipHead}>
                  <Icon name={ship.unlocked ? 'check' : 'bag'} size={20} color={habitat.forest.ink} />
                  <Text style={styles.shipText}>
                    {ship.unlocked ? "You've unlocked free shipping" : `${money(ship.remainingCents, currency)} more for free shipping`}
                  </Text>
                </View>
                <ProgressBar value={ship.fraction} color={habitat.forest.main} track={colors.card} height={12} />
                {burst > 0 ? <Confetti key={burst} /> : null}
              </View>
            ) : null}

            {cart.items.map((l) => {
              const p = byId.get(l.product_id);
              const image = p?.swatches?.find((s) => s.name === l.variant)?.image ?? p?.images?.[0];
              return (
                <View key={`${l.product_id}-${l.variant ?? ''}`} style={styles.edge}>
                  <View style={styles.line}>
                    <View style={styles.thumb}>
                      {image ? <FadeImage source={{ uri: image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.lineTitle} numberOfLines={2}>
                        {p?.title ?? 'Item'}
                      </Text>
                      {l.variant ? <Text style={styles.lineSub}>Colour: {l.variant}</Text> : null}
                      <View style={{ alignSelf: 'flex-start', marginTop: 8 }}>
                        <QtyStepper value={l.qty} max={MAX_QTY} onChange={(n) => cart.setQty(l.product_id, l.variant, n)} />
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}

            {suggestions.length > 0 ? (
              <View style={{ gap: 10, marginTop: 14 }}>
                <Text style={styles.h2}>You might also like</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginHorizontal: -18 }}
                  contentContainerStyle={{ gap: 12, paddingHorizontal: 18, paddingBottom: 4 }}
                >
                  {suggestions.map((p) => (
                    <View key={p.id} style={styles.edge}>
                      <View style={styles.suggest}>
                        <View style={styles.suggestImg}>
                          {p.images?.[0] ? <FadeImage source={{ uri: p.images[0] }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
                        </View>
                        <Text style={styles.suggestTitle} numberOfLines={2}>
                          {p.title}
                        </Text>
                        <Text style={styles.suggestPrice}>{money(p.price_cents, p.currency)}</Text>
                        {/* A product with colours needs a pick first, so it opens its page. */}
                        <Button
                          size="sm"
                          variant={p.variants.length > 0 ? 'secondary' : 'primary'}
                          label={p.variants.length > 0 ? 'View' : 'Add'}
                          onPress={() => (p.variants.length > 0 ? router.push(`/product/${p.id}`) : cart.add({ product_id: p.id, variant: null, qty: 1 }))}
                        />
                      </View>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink },
  count: {
    fontFamily: font.display,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.tan,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 36 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: font.display, fontSize: 26, color: colors.ink },
  emptySub: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft, textAlign: 'center', marginBottom: 8 },
  shipBox: { borderRadius: 22, backgroundColor: habitat.forest.tint, padding: 16, gap: 10, borderBottomWidth: 4, borderBottomColor: habitat.forest.main },
  shipHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shipText: { flex: 1, fontFamily: font.display, fontSize: 17, color: habitat.forest.ink },
  edge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  line: { flexDirection: 'row', gap: 14, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 12 },
  thumb: { width: 88, height: 88, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.tan },
  lineTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  lineSub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft },
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  suggest: { width: 150, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 10, gap: 6 },
  suggestImg: { height: 104, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.tan },
  suggestTitle: { fontFamily: font.title, fontSize: 14.5, lineHeight: 18, color: colors.ink, minHeight: 36 },
  suggestPrice: { fontFamily: font.display, fontSize: 15, color: colors.ink },
  bar: { backgroundColor: colors.card, borderTopWidth: 1.5, borderTopColor: line, paddingHorizontal: 18, paddingTop: 14, gap: 10 },
  subRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  subLabel: { fontFamily: font.title, fontSize: 17, color: colors.inkSoft },
  subValue: { fontFamily: font.display, fontSize: 22, color: colors.ink },
  error: { fontFamily: font.bold, fontSize: 13, color: colors.terracotta, textAlign: 'center' },
});
