import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { RoundButton } from '@/components/RoundButton';
import { Skeleton } from '@/components/Skeleton';
import { getMyOrders } from '@/api';
import { money, shortDate } from '@/format';
import { Icon } from '@/components/Icon';
import { ORDER_STATUS } from '@/orderStatus';
import { colors, edge, font, line } from '@/theme';
import type { Order } from '@/types';

function itemSummary(order: Order): string {
  const items = order.order_items ?? [];
  if (items.length === 0) return 'Order';
  const first = items[0];
  const label = `${first.products?.title ?? 'Item'}${first.variant ? ` · ${first.variant}` : ''}`;
  return items.length > 1 ? `${label} and ${items.length - 1} more` : label;
}

/** Every order you've placed, newest first. */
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
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text style={styles.h1}>My orders</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 40, gap: 12 }}>
        {loading && orders.length === 0 ? [0, 1, 2].map((i) => <Skeleton key={i} height={104} round={22} />) : null}

        {!loading && orders.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Icon name="bag" size={34} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySub}>Every keepsake comes with a real wild animal to follow.</Text>
            <Button label="Browse the shop" style={{ alignSelf: 'stretch', marginTop: 8 }} onPress={() => router.replace('/shop')} />
          </View>
        ) : null}

        {orders.map((order) => {
          const st = ORDER_STATUS[order.status];
          return (
            <Pressable key={order.id} onPress={() => router.push(`/order/${order.id}`)} accessibilityRole="button" accessibilityLabel={`${itemSummary(order)}, ${st.label}`}>
              {({ pressed }) => (
                <View style={[styles.edge, { paddingTop: pressed ? edge.pressed : 0, paddingBottom: pressed ? 1 : 3 }]}>
                  <View style={styles.row}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.rowHead}>
                        <Chip size="sm" tone={st.tone} label={st.label} />
                        <Text style={styles.rowDate}>{shortDate(order.created_at)}</Text>
                      </View>
                      <Text style={styles.rowSummary} numberOfLines={2}>
                        {itemSummary(order)}
                      </Text>
                      <Text style={styles.rowTotal}>{money(order.total_cents, order.currency)}</Text>
                    </View>
                    <Icon name="chevron" size={20} color={colors.faint} />
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink },
  edge: { borderRadius: 22, backgroundColor: line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 16 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowDate: { fontFamily: font.bold, fontSize: 13, color: colors.muted },
  rowSummary: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  rowTotal: { fontFamily: font.title, fontSize: 16, color: colors.primary },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 50, paddingHorizontal: 18 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: font.display, fontSize: 26, color: colors.ink },
  emptySub: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft, textAlign: 'center' },
});
