import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getProducts } from '@/api';
import { CartButton } from '@/components/CartButton';
import { SET_STYLE } from '@/components/card/cardStyle';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { fillArt, SCENES } from '@/components/art/assets';
import { biomeLabel, type BiomeId } from '@/biomes';
import { Icon } from '@/components/Icon';
import { Skeleton } from '@/components/Skeleton';
import { money } from '@/format';
import { colors, edge, font, habitat, layout, line } from '@/theme';
import type { Product, Species } from '@/types';
import { useCatalog } from '@/useCatalog';

// Digital adoptions are sold on the web only (app store rules), never here.
const TYPE_LABEL: Record<string, string> = {
  bracelet: 'Bracelets',
  plush: 'Plush',
  pin: 'Pins',
  keychain: 'Keychains',
  tote: 'Totes',
  bottle: 'Bottles',
  card: 'Cards',
};

const SECTIONS: { id: Product['collection']; title: string; blurb: string }[] = [
  { id: 'seasonal', title: 'Seasonal', blurb: 'Limited runs that follow this season’s migrations.' },
  { id: 'classic', title: 'Classic collection', blurb: 'Our year-round keepsakes, each with a real animal to follow.' },
  { id: 'off_season', title: 'Off season', blurb: 'Their big journeys are done for the year, and the tracks are still yours to follow.' },
];

const PAD = 18;

/**
 * Shop: every keepsake unlocks a real animal, so each card says which habitat
 * and species it brings, and whether that species is new to your collection.
 */
export default function Shop() {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  const [type, setType] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { catalog } = useCatalog();

  useEffect(() => {
    getProducts()
      .then((all) => setProducts(all.filter((p) => p.type !== 'digital')))
      .catch(() => {})
      .finally(() => setLoaded(true));
    getAllSpecies()
      .then(setSpecies)
      .catch(() => {});
  }, []);

  const ownedSpecies = useMemo(() => {
    const ids = new Set<string>();
    for (const e of catalog.byId.values()) if (e.owned) ids.add(e.animal.species_id);
    return ids;
  }, [catalog]);
  const types = useMemo(() => Object.keys(TYPE_LABEL).filter((t) => products.some((p) => p.type === t)), [products]);
  const activeType = type && types.includes(type) ? type : (types[0] ?? null);
  const visible = useMemo(() => products.filter((p) => p.type === activeType), [products, activeType]);
  const newest = useMemo(
    () => [...products].sort((a, b) => Date.parse(b.created_at ?? '') - Date.parse(a.created_at ?? ''))[0] ?? null,
    [products],
  );
  const speciesOf = (p: Product) => species.find((s) => s.id === p.unlock_species_id) ?? null;
  const biomeOf = (p: Product): BiomeId =>
    speciesOf(p)?.biome ?? (p.unlock_category === 'air' ? 'skies' : p.unlock_category === 'land' ? 'savanna' : 'ocean');
  const heroImage = (p: Product) => p.banner_image ?? speciesOf(p)?.hero_image ?? p.images?.[0] ?? null;
  const cardFor = (p: Product, big?: boolean) => (
    <ProductCard
      key={p.id}
      product={p}
      image={heroImage(p)}
      biome={biomeOf(p)}
      species={speciesOf(p)}
      owned={!!p.unlock_species_id && ownedSpecies.has(p.unlock_species_id)}
      big={big}
    />
  );

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.h1}>Shop</Text>
        <CartButton />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + layout.tabBarSpace + 16 }}>
        {/* A filter only once there is more than one kind of keepsake. */}
        {types.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
            {types.map((t) => {
              const on = t === activeType;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.pill, on && styles.pillOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.pillText, on && styles.pillTextOn]}>{TYPE_LABEL[t]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {!loaded ? (
          <View style={styles.loading}>
            <Skeleton height={250} round={26} />
            <Skeleton height={22} width="40%" style={{ marginTop: 18 }} />
            <Skeleton height={200} round={26} />
          </View>
        ) : null}

        {newest ? (
          <View style={styles.section}>
            <Text style={styles.h2}>New</Text>
            {cardFor(newest, true)}
          </View>
        ) : null}

        {SECTIONS.map((sec) => {
          const items = visible.filter((p) => (p.collection ?? 'classic') === sec.id);
          if (items.length === 0) return null;
          return (
            <View key={sec.id} style={styles.section}>
              <Text style={styles.h2}>{sec.title}</Text>
              <Text style={styles.blurb}>{sec.blurb}</Text>
              {items.map((p) => cardFor(p))}
            </View>
          );
        })}

        {loaded && products.length > 0 && visible.length === 0 ? <Text style={styles.empty}>Nothing here yet.</Text> : null}
        {loaded && products.length === 0 ? <Text style={styles.empty}>The shop couldn't load. Check your connection and try again.</Text> : null}
      </ScrollView>
    </View>
  );
}

/** The banner painting, or the habitat painting when there is none or it fails to load. */
function BannerArt({ uri, biome }: { uri: string | null; biome: BiomeId }) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) return <Image source={SCENES[biome]} style={fillArt} resizeMode="cover" />;
  return <FadeImage source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" onError={() => setFailed(true)} />;
}

// Only real product shots (cut-outs uploaded under products/ by
// tools/photos/set-product-image.mjs) sit on the banner. Until those exist a
// product's first image is a wildlife photo, which would cover the animal.
const isProductShot = (url: string | undefined) => !!url && url.includes('/animal-photos/products/');

/**
 * One keepsake: painted banner in its habitat's colours, then the name, what it
 * unlocks, colours and price. `big` is the featured "New" card.
 */
function ProductCard({
  product,
  image,
  biome,
  species,
  owned,
  big,
}: {
  product: Product;
  image: string | null;
  biome: BiomeId;
  species: Species | null;
  owned: boolean;
  big?: boolean;
}) {
  const t = habitat[biome];
  const colours = product.swatches?.length || product.variants?.length || 0;
  const shot = product.images?.[0];
  return (
    <Pressable onPress={() => router.push(`/product/${product.id}`)} accessibilityRole="button" accessibilityLabel={`${product.title}, ${money(product.price_cents, product.currency)}`}>
      {({ pressed }) => (
        <View style={[styles.edge, { backgroundColor: t.main, paddingTop: pressed ? edge.pressed : 0, paddingBottom: pressed ? edge.pressed : edge.width }]}>
          <View style={[styles.card, { borderColor: t.main }]}>
            <View style={[styles.banner, { height: big ? 170 : 120 }]}>
              <BannerArt uri={image} biome={biome} />
              <View style={styles.bannerTags}>
                <Chip size="sm" tone={biome} icon={SET_STYLE[biome].icon} label={biomeLabel(biome)} />
                {product.collection === 'off_season' ? <Chip size="sm" tone="neutral" label="Off season" /> : null}
              </View>
              {shot && shot !== image && isProductShot(shot) ? <FadeImage source={{ uri: shot }} style={styles.shot} resizeMode="contain" /> : null}
            </View>
            <View style={styles.body}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.title, big && { fontSize: 24 }]} numberOfLines={2}>
                  {product.title}
                </Text>
                {big && product.tagline ? (
                  <Text style={styles.tagline} numberOfLines={2}>
                    {product.tagline}
                  </Text>
                ) : null}
                {species ? (
                  <View style={styles.unlock}>
                    <Icon name={owned ? 'check' : 'cards'} size={15} color={owned ? t.ink : colors.primaryDark} />
                    <Text style={[styles.unlockText, { color: owned ? t.ink : colors.primaryDark }]} numberOfLines={1}>
                      {owned ? `${species.common_name} · in your collection` : `Unlocks a real ${species.common_name}`}
                    </Text>
                  </View>
                ) : null}
                {colours > 0 ? (
                  <Text style={styles.meta}>
                    {colours} colour{colours === 1 ? '' : 's'}
                  </Text>
                ) : null}
              </View>
              <View style={styles.priceCol}>
                <Text style={styles.price}>{money(product.price_cents, product.currency)}</Text>
                <View style={styles.go}>
                  <Icon name="chevron" size={18} color={colors.onDark} />
                </View>
              </View>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingBottom: 4 },
  h1: { fontFamily: font.display, fontSize: 38, color: colors.ink },
  pills: { gap: 8, paddingHorizontal: PAD, paddingVertical: 10 },
  pill: { paddingHorizontal: 18, height: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: colors.tan, borderBottomWidth: 3, borderBottomColor: line },
  pillOn: { backgroundColor: colors.primaryTint, borderBottomColor: colors.primary },
  pillText: { fontFamily: font.title, fontSize: 15.5, color: colors.inkSoft },
  pillTextOn: { color: colors.primaryDark },
  loading: { paddingHorizontal: PAD, marginTop: 6, gap: 12 },
  section: { paddingHorizontal: PAD, marginTop: 22, gap: 12 },
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  blurb: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.inkSoft, marginTop: -8 },
  edge: { borderRadius: 26 },
  card: { borderRadius: 26, borderWidth: 2, overflow: 'hidden', backgroundColor: colors.card },
  banner: { overflow: 'hidden', backgroundColor: colors.night3 },
  bannerTags: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 },
  shot: { position: 'absolute', right: 8, bottom: 6, width: 104, height: 104 },
  body: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  title: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  tagline: { fontFamily: font.semibold, fontSize: 14, lineHeight: 19, color: colors.inkSoft },
  unlock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  unlockText: { fontFamily: font.extrabold, fontSize: 13.5, flexShrink: 1 },
  meta: { fontFamily: font.semibold, fontSize: 13, color: colors.muted },
  priceCol: { alignItems: 'flex-end', gap: 8 },
  price: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  go: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { fontFamily: font.bold, fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: 24, paddingHorizontal: 40 },
});
