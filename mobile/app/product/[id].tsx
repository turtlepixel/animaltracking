import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPartnerForSpecies, getProducts, getSpecies } from '@/api';
import { useCart } from '@/cart';
import { MAX_QTY } from '@/cartState';
import { Accordion } from '@/components/Accordion';
import { Button } from '@/components/Button';
import { CartButton } from '@/components/CartButton';
import { Chip } from '@/components/Chip';
import { RoundButton } from '@/components/RoundButton';
import { IucnScale } from '@/components/IucnScale';
import { QtyStepper } from '@/components/QtyStepper';
import { DEFAULT_FAQ } from '@/content/faq';
import { money } from '@/format';
import { biomeLabel } from '@/biomes';
import { normalizeIucn } from '@/iucn';
import { Icon, type IconName } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { DetailSkeleton } from '@/components/Skeleton';
import { colors, font, habitat, line } from '@/theme';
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

const STEPS: { icon: IconName; text: string }[] = [
  { icon: 'scan', text: 'Scan the card to meet your animal' },
  { icon: 'route', text: 'Follow its real journey on the map' },
  { icon: 'starFill', text: 'Earn relics and badges as you follow' },
];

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
  const biome = species?.biome ?? null;
  const t = habitat[biome ?? 'other'];

  function addToCart() {
    if (!product || needsVariant) return;
    cart.add({ product_id: product.id, variant, qty });
    setAdded(true);
  }

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Gallery, edge to edge, with the buttons floating over it */}
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {(images.length ? images : [null]).map((uri, i) => (
              <View key={uri ?? i} style={[styles.slide, { width, height: insets.top + 320, backgroundColor: t.tint }]}>
                {uri ? <FadeImage source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
              </View>
            ))}
          </ScrollView>
          <View style={[styles.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
            <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/shop'))} />
            <CartButton />
          </View>
          {images.length > 1 ? (
            <View style={styles.dots}>
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          {/* Name, price and what it unlocks */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{product.title}</Text>
            <Text style={styles.price}>{money(product.price_cents, product.currency)}</Text>
          </View>
          <View style={styles.tags}>
            {biome ? <Chip tone={biome} icon="leaf" label={biomeLabel(biome)} /> : null}
            <Chip tone="coral" icon="cards" label={`Unlocks a real ${species?.common_name ?? animalNoun}`} style={{ flexShrink: 1 }} />
          </View>

          {!isDigital && hasVariants ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>
                Colour{variant ? <Text style={styles.labelValue}>: {variant}</Text> : <Text style={styles.labelHint}> (pick one)</Text>}
              </Text>
              <View style={styles.swatches}>
                {product.variants.map((v) => {
                  const sw = swatchFor(v);
                  const on = v === variant;
                  return sw ? (
                    <Pressable
                      key={v}
                      onPress={() => setVariant(v)}
                      accessibilityLabel={v}
                      accessibilityState={{ selected: on }}
                      style={[styles.swatchRing, on && styles.swatchRingOn]}
                    >
                      <View style={[styles.swatch, { backgroundColor: sw.hex }]} />
                    </Pressable>
                  ) : (
                    <Pressable key={v} onPress={() => setVariant(v)} accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>{v}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* How it works */}
          <View style={styles.edgeLine}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Each {TYPE_SINGULAR[product.type] ?? 'keepsake'} comes with a real {animalNoun} to follow
              </Text>
              {STEPS.map((step, i) => (
                <View key={step.text} style={styles.step}>
                  <View style={styles.stepNode}>
                    <Icon name={step.icon} size={18} color={colors.onDark} />
                  </View>
                  <Text style={styles.stepText}>
                    <Text style={styles.stepNum}>{i + 1}. </Text>
                    {step.text}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.surprise}>
            <Icon name="starFill" size={26} color={colors.goldInk} />
            <Text style={styles.surpriseText}>
              <Text style={styles.surpriseTitle}>Surprise inside. </Text>
              You don't choose your animal: scanning matches you with a real tracked {animalNoun}. It could be common, or legendary.
            </Text>
          </View>

          {/* How you're helping */}
          {partner || product.conservation_cents > 0 || species ? (
            <View style={styles.edgeLine}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>How you're helping</Text>
                {partner ? (
                  <View style={styles.partner}>
                    {partner.logo_url ? <FadeImage source={{ uri: partner.logo_url }} style={styles.logo} resizeMode="contain" /> : null}
                    <Text style={styles.partnerName}>{partner.name}</Text>
                  </View>
                ) : null}
                {product.conservation_cents > 0 ? (
                  <Text style={styles.helpText}>
                    {money(product.conservation_cents, product.currency)} of every purchase goes to {partner?.name ?? 'conservation'}.
                  </Text>
                ) : null}
                {species ? <IucnScale code={normalizeIucn(species.iucn_status)} /> : null}
              </View>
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
            <Button
              label={added ? 'Added to cart' : needsVariant ? 'Pick a colour' : 'Add to cart'}
              variant={added ? 'secondary' : 'primary'}
              disabled={needsVariant}
              onPress={addToCart}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  slide: { overflow: 'hidden' },
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  dots: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(10,31,51,0.35)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,246,234,0.6)' },
  dotOn: { backgroundColor: colors.onDark, width: 18 },

  // The body slides up over the bottom of the gallery.
  body: { marginTop: -26, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.cream, paddingHorizontal: 18, paddingTop: 22, gap: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { flex: 1, fontFamily: font.display, fontSize: 28, lineHeight: 33, color: colors.ink },
  price: { fontFamily: font.display, fontSize: 26, color: colors.primary, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -8 },
  label: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  labelValue: { fontFamily: font.title, color: colors.inkSoft },
  labelHint: { fontFamily: font.semibold, fontSize: 15, color: colors.muted },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatchRingOn: { borderColor: colors.primary },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: line },
  chip: { paddingHorizontal: 18, height: 40, justifyContent: 'center', borderRadius: 999, backgroundColor: colors.tan, borderBottomWidth: 3, borderBottomColor: line },
  chipOn: { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark },
  chipText: { fontFamily: font.title, fontSize: 15, color: colors.inkSoft },
  chipTextOn: { color: colors.onDark },

  edgeLine: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 14 },
  cardTitle: { fontFamily: font.display, fontSize: 20, lineHeight: 25, color: colors.ink },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNode: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { fontFamily: font.display, color: colors.primary },
  stepText: { flex: 1, fontFamily: font.bold, fontSize: 15.5, lineHeight: 21, color: colors.ink },
  surprise: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 22, backgroundColor: colors.goldTint, padding: 16 },
  surpriseTitle: { fontFamily: font.display, color: colors.ink },
  surpriseText: { flex: 1, fontFamily: font.semibold, fontSize: 14.5, lineHeight: 21, color: colors.inkSoft },
  partner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 64, height: 48 },
  partnerName: { flex: 1, fontFamily: font.display, fontSize: 17, color: colors.ink },
  helpText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft },

  bar: { backgroundColor: colors.card, borderTopWidth: 1.5, borderTopColor: line, paddingHorizontal: 18, paddingTop: 12, gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  total: { fontFamily: font.display, fontSize: 19, color: colors.ink },
  webNote: { textAlign: 'center', fontFamily: font.semibold, fontSize: 14, color: colors.muted, paddingVertical: 8 },
});
