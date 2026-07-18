import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { getProducts } from '@/api';
import { money } from '@/format';
import { colors, font, radius } from '@/theme';
import type { Product } from '@/types';

// Digital adoptions still route to the web (App Store compliance for pure digital goods).
const WEB_STORE = 'https://wanderwild.example';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [product, setProduct] = useState<Product | null>(null);
  const [variant, setVariant] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    getProducts()
      .then((all) => setProduct(all.find((p) => p.id === id) ?? null))
      .catch(() => {});
  }, [id]);

  if (!product) return <View style={styles.fill} />;
  const isDigital = product.type === 'digital';
  const hasVariants = product.variants.length > 0;
  const needsVariant = hasVariants && !variant;
  const lineTotal = product.price_cents * qty;

  return (
    <View style={styles.fill}>
      <View style={styles.hero}>
        {product.images?.[0] ? (
          <Image source={{ uri: product.images[0] }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
        ) : (
          <Text style={styles.heroText}>( {product.title} photo )</Text>
        )}
        <Pressable style={[styles.back, { top: insets.top + 6 }]} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, gap: 13 }}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{product.title}</Text>
            {product.variants.length > 0 ? (
              <Text style={styles.variants}>{product.variants.join(' · ')}</Text>
            ) : null}
          </View>
          <Text style={styles.price}>{money(product.price_cents, product.currency)}</Text>
        </View>

        {product.description ? <Text style={styles.desc}>{product.description}</Text> : null}

        {!isDigital && hasVariants ? (
          <View>
            <Text style={styles.sectionLabel}>COLOUR</Text>
            <View style={styles.chipRow}>
              {product.variants.map((v) => {
                const selected = v === variant;
                return (
                  <Pressable
                    key={v}
                    onPress={() => setVariant(v)}
                    style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
                  >
                    <Text style={[styles.chipText, selected ? styles.chipTextOn : styles.chipTextOff]}>{v}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {!isDigital ? (
          <View>
            <Text style={styles.sectionLabel}>QUANTITY</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepBtn}
                disabled={qty <= 1}
                onPress={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Text style={[styles.stepBtnText, qty <= 1 && styles.stepBtnTextDisabled]}>−</Text>
              </Pressable>
              <Text style={styles.stepCount}>{qty}</Text>
              <Pressable
                style={styles.stepBtn}
                disabled={qty >= 5}
                onPress={() => setQty((q) => Math.min(5, q + 1))}
              >
                <Text style={[styles.stepBtnText, qty >= 5 && styles.stepBtnTextDisabled]}>+</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.surprise}>
          <View style={styles.surpriseBadge}>
            <Text style={styles.surpriseQ}>?</Text>
          </View>
          <Text style={styles.surpriseText}>
            <Text style={{ color: '#F7F2E7', fontFamily: font.black }}>Surprise inside. </Text>
            You don't choose your animal — scanning reveals a randomly assigned real animal. It could
            be common… or legendary.
          </Text>
        </View>

        {product.conservation_cents > 0 ? (
          <View style={styles.donate}>
            <Text style={styles.donateText}>
              {money(product.conservation_cents, product.currency)} of this funds conservation.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={{ padding: 24, paddingBottom: insets.bottom + 20, gap: 8 }}>
        {isDigital ? (
          <>
            <Button label="Buy on wanderwild.com" onPress={() => Linking.openURL(WEB_STORE)} />
            <Text style={styles.webNote}>Checkout happens securely on the web. Your QR unlocks instantly.</Text>
          </>
        ) : (
          <>
            <View style={styles.priceLine}>
              <Text style={styles.priceLineLabel}>Total</Text>
              <Text style={styles.priceLineValue}>{money(lineTotal, product.currency)}</Text>
            </View>
            <Button
              label={`Adopt now · ${money(lineTotal, product.currency)}`}
              disabled={needsVariant}
              onPress={() =>
                router.push({
                  pathname: '/checkout',
                  params: { productId: product.id, variant: variant ?? '', qty: String(qty) },
                })
              }
            />
            {needsVariant ? <Text style={styles.hint}>Pick a colour to continue.</Text> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  hero: { height: 280, backgroundColor: '#E2D8C0', alignItems: 'center', justifyContent: 'center' },
  heroText: { fontFamily: 'monospace', fontSize: 11, color: '#8C8266' },
  back: { position: 'absolute', left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(251,247,237,0.85)', alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bold, fontSize: 26, color: colors.ink, marginTop: -4 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { fontFamily: font.black, fontSize: 25, color: colors.ink },
  variants: { fontFamily: font.bold, fontSize: 13, color: colors.muted, marginTop: 3 },
  price: { fontFamily: font.black, fontSize: 23, color: colors.primary },
  desc: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, lineHeight: 22 },
  sectionLabel: { fontFamily: font.black, fontSize: 11, letterSpacing: 1.5, color: colors.muted, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1.5 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipOff: { backgroundColor: 'transparent', borderColor: 'rgba(34,48,30,0.2)' },
  chipText: { fontFamily: font.extrabold, fontSize: 13.5 },
  chipTextOn: { color: colors.onDark },
  chipTextOff: { color: colors.inkSoft },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(34,48,30,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontFamily: font.black, fontSize: 20, color: colors.ink, marginTop: -2 },
  stepBtnTextDisabled: { color: colors.faint },
  stepCount: { fontFamily: font.black, fontSize: 18, color: colors.ink, minWidth: 24, textAlign: 'center' },
  surprise: { flexDirection: 'row', gap: 12, borderRadius: radius.md, backgroundColor: colors.forest, padding: 15 },
  surpriseBadge: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(232,223,200,0.15)', alignItems: 'center', justifyContent: 'center' },
  surpriseQ: { fontFamily: font.black, fontSize: 16, color: colors.sand },
  surpriseText: { flex: 1, fontFamily: font.bold, fontSize: 12.5, color: colors.sandDim, lineHeight: 18 },
  donate: { borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', padding: 15 },
  donateText: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft },
  priceLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  priceLineLabel: { fontFamily: font.bold, fontSize: 13, color: colors.muted },
  priceLineValue: { fontFamily: font.black, fontSize: 18, color: colors.ink },
  hint: { textAlign: 'center', fontFamily: font.bold, fontSize: 12, color: colors.terracotta },
  webNote: { textAlign: 'center', fontFamily: font.semibold, fontSize: 12, color: colors.muted },
});
