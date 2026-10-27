import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProducts } from '@/api';
import { money } from '@/format';
import { colors, font, layout, radius } from '@/theme';
import type { Product } from '@/types';

export default function Shop() {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [tab, setTab] = useState<'bracelet' | 'plush'>('bracelet');

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => {});
  }, []);

  const physical = useMemo(() => products.filter((p) => p.type === tab), [products, tab]);
  const digital = useMemo(() => products.find((p) => p.type === 'digital'), [products]);

  return (
    <LinearGradient colors={[colors.night, '#14291B']} style={styles.fill}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22 }}>
        <Text style={styles.h1}>Shop</Text>
        <View style={styles.tabs}>
          {(['bracelet', 'plush'] as const).map((t) => {
            const on = tab === t;
            return (
              <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, on && styles.tabOn]}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t === 'bracelet' ? 'Bracelets' : 'Plush'}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>Every piece unlocks a surprise tracked animal of that species.</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + layout.tabBarSpace, gap: 13 }}>
        {physical.map((p) => (
          <Pressable key={p.id} style={styles.card} onPress={() => router.push(`/product/${p.id}`)}>
            <LinearGradient colors={['#155066', '#0E3140']} style={StyleSheet.absoluteFill} />
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>{p.title}</Text>
              <Text style={styles.cardVariants}>{p.variants.length} colors</Text>
              <View style={styles.pricePill}>
                <Text style={styles.pricePillText}>{money(p.price_cents, p.currency)} · 1 animal</Text>
              </View>
            </View>
            <View style={styles.cardPhoto}>
              {p.images?.[0] ? (
                <Image source={{ uri: p.images[0] }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
              ) : (
                <Text style={styles.cardPhotoText}>( photo )</Text>
              )}
            </View>
          </Pressable>
        ))}
        {physical.length === 0 && <Text style={styles.emptyNote}>No {tab} products yet.</Text>}

        {digital && (
          <Pressable style={styles.digital} onPress={() => router.push(`/product/${digital.id}`)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.digitalTitle}>Digital adoption</Text>
              <Text style={styles.digitalSub}>No product — instant animal, all proceeds to conservation</Text>
            </View>
            <View style={styles.digitalPrice}>
              <Text style={styles.digitalPriceText}>{money(digital.price_cents, digital.currency)}</Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  h1: { fontFamily: font.black, fontSize: 30, color: '#F7F2E7' },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 16 },
  tab: { paddingHorizontal: 20, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(232,223,200,0.1)' },
  tabOn: { backgroundColor: colors.sand },
  tabText: { fontFamily: font.black, fontSize: 13.5, color: '#C9D3BE' },
  tabTextOn: { color: colors.night2 },
  note: { fontFamily: font.bold, fontSize: 12, color: '#7C8B77', marginTop: 12 },
  card: { height: 148, borderRadius: radius.xl, overflow: 'hidden', flexDirection: 'row' },
  cardBody: { flex: 1, padding: 18, justifyContent: 'space-between' },
  cardTitle: { fontFamily: font.black, fontSize: 23, color: '#F7F2E7' },
  cardVariants: { fontFamily: font.bold, fontSize: 12, color: 'rgba(247,242,231,0.6)', marginTop: 3 },
  pricePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(11,23,16,0.35)',
  },
  pricePillText: { fontFamily: font.black, fontSize: 11.5, color: colors.sand },
  cardPhoto: { width: 146, backgroundColor: 'rgba(251,247,237,0.1)', alignItems: 'center', justifyContent: 'center' },
  cardPhotoText: { fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(251,247,237,0.8)' },
  emptyNote: { fontFamily: font.bold, color: colors.onDarkFaint, textAlign: 'center', paddingVertical: 20 },
  digital: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    backgroundColor: 'rgba(232,223,200,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(232,223,200,0.15)',
    padding: 16,
  },
  digitalTitle: { fontFamily: font.black, fontSize: 15, color: '#F7F2E7' },
  digitalSub: { fontFamily: font.bold, fontSize: 11.5, color: colors.onDarkFaint, marginTop: 2 },
  digitalPrice: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.sand },
  digitalPriceText: { fontFamily: font.black, fontSize: 13, color: colors.ink },
});
