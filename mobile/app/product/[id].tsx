import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { getPartnerForSpecies, getProducts, getSpecies } from '@/api';
import { useCart } from '@/cart';
import { MAX_QTY } from '@/cartState';
import { Accordion } from '@/components/Accordion';
import { Button } from '@/components/Button';
import { CartButton } from '@/components/CartButton';
import { IucnScale } from '@/components/IucnScale';
import { QtyStepper } from '@/components/QtyStepper';
import { DEFAULT_FAQ } from '@/content/faq';
import { money } from '@/format';
import { normalizeIucn } from '@/iucn';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { DetailSkeleton } from '@/components/Skeleton';
import { colors, font, radius } from '@/theme';
import type { Partner, Product, Species } from '@/types';

const TYPE_SINGULAR: Record<string, string> = {
  bracelet: 'bracelet',
  plush: 'plush',
  pin: 'pin',
  keychain: 'keychain',
  tote: 'tote',
  bottle: 'bottle',
  card: 'card',
  digital: 'adoption',
};
const CATEGORY_NOUN: Record<string, string> = { sea: 'sea animal', land: 'land animal', air: 'bird' };

const STEPS = ['Scan the card to meet your animal', 'Follow its real journey on the map', 'Earn relics as you follow'];

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cart = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [species, setSpecies] = useState<Species | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [variant, setVariant] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    getProducts()
      .then((all) => setProduct(all.find((p) => p.id === id) ?? null))
      .catch(() => {});
  }, [id]);

  const speciesId = product?.unlock_species_id;
  useEffect(() => {
    if (!speciesId) return;
    getSpecies(speciesId).then(setSpecies).catch(() => {});
    getPartnerForSpecies(speciesId).then(setPartner).catch(() => {});
  }, [speciesId]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(t);
  }, [added]);

  // The chosen swatch's own photo leads the gallery.
  const images = useMemo(() => {
    const swatchImage = product?.swatches?.find((s) => s.name === variant)?.image;
    return [...new Set([swatchImage, ...(product?.images ?? [])].filter((x): x is string => !!x))];
  }, [product, variant]);

  if (!product) return <DetailSkeleton />;

  const isDigital = product.type === 'digital';
  const hasVariants = product.variants.length > 0;
  const needsVariant = hasVariants && !variant;
  const swatchFor = (v: string) => product.swatches?.find((s) => s.name === v);
  const animalNoun = species?.common_name.toLowerCase() ?? (product.unlock_category ? CATEGORY_NOUN[product.unlock_category] : 'wild animal');
  const faq = product.faq?.length ? product.faq : DEFAULT_FAQ;

  function addToCart() {
    if (!product || needsVariant) return;
    cart.add({ product_id: product.id, variant, qty });
    setAdded(true);
  }

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()} accessibilityLabel="Back">
          <Icon name="back" size={22} color={colors.onDark} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {species?.common_name ?? 'Shop'}
        </Text>
        <CartButton />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {(images.length ? images : [null]).map((uri, i) => (
              <View key={uri ?? i} style={[styles.slide, { width }]}>
                {uri ? <FadeImage source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
              </View>
            ))}
          </ScrollView>
          {images.length > 1 ? (
            <View style={styles.dots}>
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>{product.title}</Text>
          {variant ? <Text style={styles.variantName}>{variant}</Text> : null}

          {!isDigital && hasVariants ? (
            <View style={styles.swatches}>
              {product.variants.map((v) => {
                const sw = swatchFor(v);
                const on = v === variant;
                return sw ? (
                  <Pressable key={v} onPress={() => setVariant(v)} accessibilityLabel={v} style={[styles.swatchRing, on && styles.swatchRingOn]}>
                    <View style={[styles.swatch, { backgroundColor: sw.hex }]} />
                  </Pressable>
                ) : (
                  <Pressable key={v} onPress={() => setVariant(v)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{v}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Wavy divider */}
          <View style={styles.dividerBlock}>
            <Svg width="100%" height={16} viewBox="0 0 300 16" preserveAspectRatio="none">
              <Path d="M0 8 Q 12.5 0 25 8 T 50 8 T 75 8 T 100 8 T 125 8 T 150 8 T 175 8 T 200 8 T 225 8 T 250 8 T 275 8 T 300 8" fill="none" stroke={colors.primary} strokeWidth={2} strokeDasharray="5 5" />
            </Svg>
            <Text style={styles.dividerText}>
              Each {TYPE_SINGULAR[product.type] ?? 'keepsake'} comes with a real {animalNoun} to track
            </Text>
          </View>

          {/* Steps joined by a dashed path */}
          <View style={styles.steps}>
            <View style={styles.stepRail} />
            {STEPS.map((s, i) => (
              <View key={s} style={styles.step}>
                <View style={styles.stepNode}>
                  <Text style={styles.stepNum}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{s}</Text>
              </View>
            ))}
          </View>

          <View style={styles.surprise}>
            <Text style={styles.surpriseText}>
              <Text style={{ color: colors.onDark, fontFamily: font.black }}>Surprise inside. </Text>
              You don't choose your animal: scanning matches you with a real tracked {animalNoun}. It could be common… or legendary.
            </Text>
          </View>

          {/* How you're helping */}
          {partner || product.conservation_cents > 0 || species ? (
            <View style={styles.helping}>
              <Text style={styles.h2}>How you're helping</Text>
              {partner?.logo_url ? <FadeImage source={{ uri: partner.logo_url }} style={styles.logo} resizeMode="contain" /> : null}
              {partner ? <Text style={styles.partnerName}>{partner.name}</Text> : null}
              {product.conservation_cents > 0 ? (
                <Text style={styles.helpText}>
                  {money(product.conservation_cents, product.currency)} of every purchase goes to {partner?.name ?? 'conservation'}.
                </Text>
              ) : null}
              {species ? (
                <View style={{ marginTop: 14 }}>
                  <IucnScale code={normalizeIucn(species.iucn_status)} />
                </View>
              ) : null}
            </View>
          ) : null}

          <Accordion title="Common questions" items={faq} />
          {product.description ? <Accordion title="Product information" items={[{ q: 'Details', a: product.description }]} /> : null}
        </View>
      </ScrollView>

      {/* Sticky bottom bar — the total is display-only; checkout re-prices on the server. */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        {isDigital ? (
          <Text style={styles.webNote}>Digital adoptions are available on wanderwild.com.</Text>
        ) : (
          <>
            <View style={styles.barRow}>
              <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(MAX_QTY, n)))} max={MAX_QTY} allowRemove={false} />
              <Text style={styles.total}>Total {money(product.price_cents * qty, product.currency)}</Text>
            </View>
            <Button label={added ? 'Added to cart ✓' : 'Add to cart'} disabled={needsVariant} onPress={addToCart} />
            {needsVariant ? <Text style={styles.hint}>Pick a colour to continue.</Text> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { backgroundColor: colors.night, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(247,242,231,0.12)', alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bold, fontSize: 26, color: colors.onDark, marginTop: -4 },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: font.black, fontSize: 17, color: colors.onDark },
  slide: { height: 300, backgroundColor: colors.sandDim },
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(247,242,231,0.55)' },
  dotOn: { backgroundColor: colors.onDark, width: 18 },
  body: { padding: 22, gap: 18 },
  title: { fontFamily: font.display, fontSize: 26, color: colors.ink },
  variantName: { fontFamily: font.bold, fontSize: 14, color: colors.muted, marginTop: -12 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatchRingOn: { borderColor: colors.primary },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(34,48,30,0.15)' },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1.5, borderColor: 'rgba(34,48,30,0.2)' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.extrabold, fontSize: 13.5, color: colors.inkSoft },
  chipTextOn: { color: colors.onDark },
  dividerBlock: { gap: 10, alignItems: 'center' },
  dividerText: { fontFamily: font.black, fontSize: 18, color: colors.primary, textAlign: 'center' },
  steps: { gap: 18, paddingLeft: 4 },
  stepRail: { position: 'absolute', left: 21, top: 18, bottom: 18, borderLeftWidth: 2, borderColor: colors.primary, borderStyle: 'dashed' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepNode: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontFamily: font.black, fontSize: 15, color: colors.onDark },
  stepText: { flex: 1, fontFamily: font.extrabold, fontSize: 15, color: colors.ink },
  surprise: { borderRadius: radius.md, backgroundColor: colors.forest, padding: 15 },
  surpriseText: { fontFamily: font.bold, fontSize: 13, color: colors.sandDim, lineHeight: 19 },
  helping: { alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.card, padding: 18 },
  h2: { fontFamily: font.black, fontSize: 20, color: colors.ink, marginBottom: 8 },
  logo: { width: 120, height: 70, marginBottom: 6 },
  partnerName: { fontFamily: font.black, fontSize: 16, color: colors.primary },
  helpText: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, textAlign: 'center', marginTop: 6 },
  bar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: 'rgba(34,48,30,0.08)', paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  total: { fontFamily: font.black, fontSize: 17, color: colors.ink },
  hint: { textAlign: 'center', fontFamily: font.bold, fontSize: 12, color: colors.terracotta },
  webNote: { textAlign: 'center', fontFamily: font.semibold, fontSize: 13, color: colors.muted, paddingVertical: 8 },
});
