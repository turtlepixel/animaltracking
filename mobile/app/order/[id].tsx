import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { getOrder } from '@/api';
import { useCart } from '@/cart';
import { money, shortDate } from '@/format';
import { colors, font, radius } from '@/theme';
import type { Order } from '@/types';

const POLL_MS = 2500;
const POLL_TIMEOUT_MS = 120000;

export default function OrderDetail() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const o = await getOrder(String(id));
      setOrder(o);
    } catch {
      // keep whatever we had; the user can retry with Refresh
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (fresh !== '1') return;
    if (!order || order.status !== 'pending' || timedOut) return;
    const interval = setInterval(load, POLL_MS);
    const timeout = setTimeout(() => setTimedOut(true), POLL_TIMEOUT_MS);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, order?.status, timedOut, load]);

  // Once a just-placed order is paid, take its lines out of the cart. Only on
  // the fresh-from-checkout visit, and only the ordered lines — opening an old
  // order from My orders must never touch the current cart.
  const cart = useCart();
  const cleared = useRef(false);
  useEffect(() => {
    if (fresh !== '1' || cleared.current || !order) return;
    if (order.status !== 'paid' && order.status !== 'fulfilled') return;
    cleared.current = true;
    for (const it of order.order_items ?? []) cart.remove(it.product_id, it.variant ?? null);
  }, [fresh, order, cart]);

  if (loading && !order) {
    return (
      <View style={[styles.fill, styles.center]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.fill, styles.center, { padding: 24 }]}>
        <Text style={styles.notFound}>We couldn't find that order.</Text>
        <Button label="Back to shop" variant="outline" style={{ marginTop: 18 }} onPress={() => router.replace('/(tabs)/shop')} />
      </View>
    );
  }

  const confirming = fresh === '1' && order.status === 'pending' && !timedOut;
  const pending = order.status === 'pending' && !confirming;

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 40, gap: 18 }}>
        {confirming ? (
          <View style={styles.confirmWrap}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={styles.confirmTitle}>Confirming your payment…</Text>
            <Text style={styles.confirmSub}>This usually takes a few seconds.</Text>
          </View>
        ) : (
          <StatusHero status={order.status} />
        )}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>ITEMS</Text>
          {(order.order_items ?? []).map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.products?.title ?? 'Item'}</Text>
                <Text style={styles.itemSub}>
                  {item.variant ? `${item.variant} · ` : ''}Qty {item.qty}
                </Text>
              </View>
              <Text style={styles.itemPrice}>{money(item.unit_price_cents * item.qty, order.currency)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <TotalsRow label="Subtotal" value={money(order.subtotal_cents, order.currency)} />
          <TotalsRow label="Shipping" value={money(order.shipping_cents, order.currency)} />
          <View style={styles.divider} />
          <TotalsRow label="Total" value={money(order.total_cents, order.currency)} big />
        </View>

        {order.shipping_address ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>SHIPPING ADDRESS</Text>
            <Text style={styles.addrText}>{order.shipping_address.name}</Text>
            <Text style={styles.addrText}>{order.shipping_address.line1}</Text>
            {order.shipping_address.line2 ? <Text style={styles.addrText}>{order.shipping_address.line2}</Text> : null}
            <Text style={styles.addrText}>
              {order.shipping_address.city}
              {order.shipping_address.region ? `, ${order.shipping_address.region}` : ''} {order.shipping_address.postal}
            </Text>
            <Text style={styles.addrText}>{order.shipping_address.country}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>ORDER</Text>
          <TotalsRow label="Status" value={statusLabel(order.status)} />
          <TotalsRow label="Placed" value={shortDate(order.created_at)} />
        </View>

        <View style={{ gap: 10 }}>
          {pending ? <Button label="Refresh" variant="outline" onPress={() => { setLoading(true); load(); }} /> : null}
          <Button label="Back to shop" variant="outline" onPress={() => router.replace('/(tabs)/shop')} />
          <Button label="Done" onPress={() => router.replace('/(tabs)/cards')} />
        </View>
      </ScrollView>
    </View>
  );
}

function StatusHero({ status }: { status: Order['status'] }) {
  if (status === 'paid') {
    return (
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>🐾🎉</Text>
        <Text style={styles.heroTitle}>You're in! 🎉</Text>
        <Text style={styles.heroCopy}>
          Your keepsake ships with a QR card. When it arrives, scan it to reveal your surprise animal —
          it could be common, or something legendary.
        </Text>
      </View>
    );
  }
  if (status === 'fulfilled') {
    return (
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>📦</Text>
        <Text style={styles.heroTitle}>On its way!</Text>
        <Text style={styles.heroCopy}>Your order has shipped. Scan the QR on the card when it arrives to meet your animal.</Text>
      </View>
    );
  }
  if (status === 'cancelled') {
    return (
      <View style={styles.heroMuted}>
        <Text style={styles.heroEmojiMuted}>—</Text>
        <Text style={styles.heroTitleMuted}>Order cancelled</Text>
        <Text style={styles.heroCopyMuted}>This order was cancelled. No charge was completed.</Text>
      </View>
    );
  }
  return (
    <View style={styles.heroMuted}>
      <Text style={styles.heroEmojiMuted}>⏳</Text>
      <Text style={styles.heroTitleMuted}>Payment pending</Text>
      <Text style={styles.heroCopyMuted}>We haven't confirmed payment yet. Tap Refresh to check again.</Text>
    </View>
  );
}

function statusLabel(status: Order['status']): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'fulfilled':
      return 'Fulfilled';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Pending';
  }
}

function TotalsRow({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <View style={styles.totalsRow}>
      <Text style={big ? styles.grandLabel : styles.totalsLabel}>{label}</Text>
      <Text style={big ? styles.grandValue : styles.totalsValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  center: { alignItems: 'center', justifyContent: 'center' },
  notFound: { fontFamily: font.bold, fontSize: 15, color: colors.muted, textAlign: 'center' },
  confirmWrap: { alignItems: 'center', paddingVertical: 30, gap: 10 },
  confirmTitle: { fontFamily: font.black, fontSize: 19, color: colors.ink, marginTop: 6 },
  confirmSub: { fontFamily: font.semibold, fontSize: 13, color: colors.muted },
  hero: { alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.forest, padding: 24, gap: 8 },
  heroEmoji: { fontSize: 42 },
  heroTitle: { fontFamily: font.display, fontSize: 24, color: colors.onDark, textAlign: 'center' },
  heroCopy: { fontFamily: font.semibold, fontSize: 13.5, color: colors.sandDim, textAlign: 'center', lineHeight: 20 },
  heroMuted: { alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(27,42,65,0.08)', padding: 24, gap: 8 },
  heroEmojiMuted: { fontSize: 34, color: colors.muted },
  heroTitleMuted: { fontFamily: font.black, fontSize: 20, color: colors.ink, textAlign: 'center' },
  heroCopyMuted: { fontFamily: font.semibold, fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  card: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.08)',
    padding: 18,
    gap: 8,
  },
  cardLabel: { fontFamily: font.black, fontSize: 11, letterSpacing: 1.5, color: colors.muted, marginBottom: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemTitle: { fontFamily: font.black, fontSize: 14.5, color: colors.ink },
  itemSub: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 2 },
  itemPrice: { fontFamily: font.bold, fontSize: 14, color: colors.inkSoft },
  divider: { height: 1, backgroundColor: 'rgba(27,42,65,0.1)' },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalsLabel: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft },
  totalsValue: { fontFamily: font.bold, fontSize: 13.5, color: colors.inkSoft },
  grandLabel: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  grandValue: { fontFamily: font.black, fontSize: 17, color: colors.primary },
  addrText: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft, lineHeight: 20 },
});
