import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { getMyOrders } from '@/api';
import { money, shortDate } from '@/format';
import { Icon } from '@/components/Icon';
import { colors, font, radius } from '@/theme';
import type { Order, OrderStatus } from '@/types';

const BADGE_BG: Record<OrderStatus, string> = {
  pending: colors.sand,
  paid: colors.primary,
  fulfilled: colors.ocean,
  cancelled: colors.sandDim,
};
const BADGE_FG: Record<OrderStatus, string> = {
  pending: colors.ink,
  paid: colors.onDark,
  fulfilled: colors.onDark,
  cancelled: colors.muted,
};
const BADGE_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  fulfilled: 'Fulfilled',
  cancelled: 'Cancelled',
};

function itemSummary(order: Order): string {
  const items = order.order_items ?? [];
  if (items.length === 0) return 'Order';
  const first = items[0];
  const label = `${first.products?.title ?? 'Item'}${first.variant ? ` · ${first.variant}` : ''} ×${first.qty}`;
  return items.length > 1 ? `${label} + ${items.length - 1} more` : label;
}

export default function Orders() {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyOrders()
        .then((r) => active && setOrders(r))
        .catch(() => {})
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 8 }]}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Icon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.h1}>My orders</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 60, gap: 12 }}>
        {!loading && orders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySub}>Adopt an animal in the shop to see it here.</Text>
            <Button label="Go to shop" style={{ marginTop: 16 }} onPress={() => router.replace('/(tabs)/shop')} />
          </View>
        ) : (
          orders.map((order) => (
            <Pressable key={order.id} style={styles.row} onPress={() => router.push(`/order/${order.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowDate}>{shortDate(order.created_at)}</Text>
                <Text style={styles.rowSummary}>{itemSummary(order)}</Text>
                <Text style={styles.rowTotal}>{money(order.total_cents, order.currency)}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: BADGE_BG[order.status] }]}>
                <Text style={[styles.badgeText, { color: BADGE_FG[order.status] }]}>{BADGE_LABEL[order.status]}</Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bold, fontSize: 26, color: colors.ink, marginTop: -4 },
  h1: { fontFamily: font.black, fontSize: 19, color: colors.ink },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(34,48,30,0.08)',
    padding: 16,
    gap: 10,
  },
  rowDate: { fontFamily: font.bold, fontSize: 11.5, color: colors.muted },
  rowSummary: { fontFamily: font.black, fontSize: 14.5, color: colors.ink, marginTop: 3 },
  rowTotal: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft, marginTop: 3 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  badgeText: { fontFamily: font.black, fontSize: 11 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  emptyTitle: { fontFamily: font.black, fontSize: 18, color: colors.ink },
  emptySub: { fontFamily: font.semibold, fontSize: 13.5, color: colors.muted, marginTop: 6, textAlign: 'center' },
});
