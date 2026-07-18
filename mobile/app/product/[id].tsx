import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { getProducts } from '@/api';
import { money } from '@/format';
import { colors, font, radius } from '@/theme';
import type { Product } from '@/types';

// Checkout lives on the web (App Store compliance): the app never sells.
const WEB_STORE = 'https://wanderwild.example';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    getProducts()
      .then((all) => setProduct(all.find((p) => p.id === id) ?? null))
      .catch(() => {});
  }, [id]);

  if (!product) return <View style={styles.fill} />;
  const isDigital = product.type === 'digital';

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
        <Button
          label={isDigital ? 'Buy on wanderwild.com' : 'Buy on wanderwild.com'}
          onPress={() => Linking.openURL(WEB_STORE)}
        />
        <Text style={styles.webNote}>
          Checkout happens securely on the web. Your QR {isDigital ? 'unlocks instantly' : 'ships with the product'}.
        </Text>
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
  surprise: { flexDirection: 'row', gap: 12, borderRadius: radius.md, backgroundColor: colors.forest, padding: 15 },
  surpriseBadge: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(232,223,200,0.15)', alignItems: 'center', justifyContent: 'center' },
  surpriseQ: { fontFamily: font.black, fontSize: 16, color: colors.sand },
  surpriseText: { flex: 1, fontFamily: font.bold, fontSize: 12.5, color: colors.sandDim, lineHeight: 18 },
  donate: { borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', padding: 15 },
  donateText: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft },
  webNote: { textAlign: 'center', fontFamily: font.semibold, fontSize: 12, color: colors.muted },
});
