import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon, type IconName } from '@/components/Icon';
import { RoundButton } from '@/components/RoundButton';
import { getOrder } from '@/api';
import { useCart } from '@/cart';
import { money, shortDate } from '@/format';
import { ORDER_STATUS, orderStep } from '@/orderStatus';
import { colors, font, habitat, line } from '@/theme';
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
        <Button label="Back to shop" variant="secondary" style={{ marginTop: 18, alignSelf: 'stretch' }} onPress={() => router.replace('/shop')} />
      </View>
    );
  }

  const confirming = fresh === '1' && order.status === 'pending' && !timedOut;
  const pending = order.status === 'pending' && !confirming;

  const step = confirming ? null : orderStep(order.status);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <RoundButton icon={fresh === '1' ? 'close' : 'back'} accessibilityLabel={fresh === '1' ? 'Close' : 'Back'} onPress={close} />
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>Your order</Text>
          <Text style={styles.placed}>Placed {shortDate(order.created_at)}</Text>
        </View>
        <Chip size="sm" tone={ORDER_STATUS[order.status].tone} label={ORDER_STATUS[order.status].label} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 40, gap: 14 }}>
        {confirming ? (
          <View style={[styles.hero, { backgroundColor: colors.card, borderBottomColor: line }]}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={styles.heroTitle}>Confirming your payment…</Text>
            <Text style={styles.heroCopy}>This usually takes a few seconds.</Text>
          </View>
        ) : (
          <StatusHero status={order.status} />
        )}

        {step != null ? <Tracker step={step} /> : null}

        <View style={styles.edge}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Items</Text>
            {(order.order_items ?? []).map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.products?.title ?? 'Item'}</Text>
                  <Text style={styles.itemSub}>
                    {item.variant ? `Colour: ${item.variant} · ` : ''}Quantity {item.qty}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>{money(item.unit_price_cents * item.qty, order.currency)}</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <TotalsRow label="Subtotal" value={money(order.subtotal_cents, order.currency)} />
            <TotalsRow label="Shipping" value={order.shipping_cents === 0 ? 'Free' : money(order.shipping_cents, order.currency)} />
            <View style={styles.divider} />
            <TotalsRow label="Total" value={money(order.total_cents, order.currency)} big />
          </View>
        </View>

        {order.shipping_address ? (
          <View style={styles.edge}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Shipping to</Text>
              <Text style={styles.addrName}>{order.shipping_address.name}</Text>
              <Text style={styles.addrText}>{order.shipping_address.line1}</Text>
              {order.shipping_address.line2 ? <Text style={styles.addrText}>{order.shipping_address.line2}</Text> : null}
              <Text style={styles.addrText}>
                {order.shipping_address.city}
                {order.shipping_address.region ? `, ${order.shipping_address.region}` : ''} {order.shipping_address.postal}
              </Text>
              <Text style={styles.addrText}>{order.shipping_address.country}</Text>
            </View>
          </View>
        ) : null}

        <View style={{ gap: 10, marginTop: 4 }}>
          <Button label="Done" onPress={() => router.replace('/cards')} />
          {pending ? (
            <Button
              label="Check payment again"
              variant="secondary"
              onPress={() => {
                setLoading(true);
                load();
              }}
            />
          ) : null}
          <Button label="Back to shop" variant="secondary" onPress={() => router.replace('/shop')} />
        </View>
      </ScrollView>
    </View>
  );
}

const HERO: Record<Order['status'], { icon: IconName; title: string; copy: string; tint: string; edge: string; ink: string }> = {
  paid: {
    icon: 'starFill',
    title: "You're in!",
    copy: 'Your keepsake ships with a QR card. When it arrives, scan it to reveal your surprise animal. It could be common, or something legendary.',
    tint: habitat.forest.tint,
    edge: habitat.forest.main,
    ink: habitat.forest.ink,
  },
  fulfilled: {
    icon: 'bag',
    title: 'On its way',
    copy: 'Your order has shipped. Scan the QR card when it arrives to meet your animal.',
    tint: habitat.ocean.tint,
    edge: habitat.ocean.main,
    ink: habitat.ocean.ink,
  },
  cancelled: {
    icon: 'close',
    title: 'Order cancelled',
    copy: 'This order was cancelled. No charge was completed.',
    tint: colors.card,
    edge: line,
    ink: colors.ink,
  },
  pending: {
    icon: 'info',
    title: 'Payment pending',
    copy: "We haven't confirmed your payment yet. Check again in a moment.",
    tint: habitat.savanna.tint,
    edge: habitat.savanna.main,
    ink: habitat.savanna.ink,
  },
};

function StatusHero({ status }: { status: Order['status'] }) {
  const h = HERO[status];
  return (
    <View style={[styles.hero, { backgroundColor: h.tint, borderBottomColor: h.edge }]}>
      <View style={styles.heroIcon}>
        <Icon name={h.icon} size={30} color={h.ink} />
      </View>
      <Text style={[styles.heroTitle, { color: h.ink }]}>{h.title}</Text>
      <Text style={styles.heroCopy}>{h.copy}</Text>
    </View>
  );
}

const STEPS: { icon: IconName; label: string }[] = [
  { icon: 'check', label: 'Paid' },
  { icon: 'bag', label: 'Shipped' },
  { icon: 'scan', label: 'Scan and meet' },
];

/** Paid, shipped, then scan the card to meet your animal. Done steps fill coral. */
function Tracker({ step }: { step: number }) {
  return (
    <View style={styles.edge}>
      <View style={[styles.card, styles.tracker]}>
        {STEPS.map((s, i) => {
          const done = i <= step;
          return (
            <React.Fragment key={s.label}>
              {i > 0 ? <View style={[styles.trackLine, i <= step && styles.trackLineOn]} /> : null}
              <View style={styles.trackStep}>
                <View style={[styles.trackNode, done && styles.trackNodeOn]}>
                  <Icon name={s.icon} size={18} color={done ? colors.onDark : colors.faint} />
                </View>
                <Text style={[styles.trackLabel, done && { color: colors.ink }]}>{s.label}</Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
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
  notFound: { fontFamily: font.display, fontSize: 20, color: colors.ink, textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  h1: { fontFamily: font.display, fontSize: 30, color: colors.ink },
  placed: { fontFamily: font.semibold, fontSize: 14, color: colors.muted },
  hero: { alignItems: 'center', borderRadius: 26, padding: 22, gap: 8, borderBottomWidth: 4 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: font.display, fontSize: 26, color: colors.ink, textAlign: 'center', marginTop: 4 },
  heroCopy: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center', lineHeight: 22 },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, backgroundColor: colors.card, borderWidth: 1.5, borderColor: line, padding: 18, gap: 10 },
  cardTitle: { fontFamily: font.display, fontSize: 19, color: colors.ink },
  tracker: { flexDirection: 'row', alignItems: 'flex-start', gap: 0, paddingHorizontal: 10 },
  trackStep: { alignItems: 'center', width: 86, gap: 6 },
  trackNode: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.tan, alignItems: 'center', justifyContent: 'center' },
  trackNodeOn: { backgroundColor: colors.primary, borderBottomWidth: 3, borderBottomColor: colors.primaryDark },
  trackLabel: { fontFamily: font.title, fontSize: 13.5, color: colors.muted, textAlign: 'center' },
  trackLine: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.tan, marginTop: 19 },
  trackLineOn: { backgroundColor: colors.primary },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  itemTitle: { fontFamily: font.title, fontSize: 16, color: colors.ink },
  itemSub: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft, marginTop: 1 },
  itemPrice: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  divider: { height: 1.5, backgroundColor: line },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalsLabel: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft },
  totalsValue: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  grandLabel: { fontFamily: font.display, fontSize: 19, color: colors.ink },
  grandValue: { fontFamily: font.display, fontSize: 24, color: colors.primary },
  addrName: { fontFamily: font.title, fontSize: 16, color: colors.ink },
  addrText: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, lineHeight: 21 },
});
