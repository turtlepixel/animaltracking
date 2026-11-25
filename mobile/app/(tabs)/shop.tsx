import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getProducts } from '@/api';
import { CartButton } from '@/components/CartButton';
import { FadeImage } from '@/components/FadeImage';
import { SCENES } from '@/components/art/assets';
import type { BiomeId } from '@/biomes';
import { Skeleton } from '@/components/Skeleton';
import { colors, font, layout, radius } from '@/theme';
import type { Product, Species } from '@/types';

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

export default function Shop() {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  const [type, setType] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getProducts()
      .then((all) => setProducts(all.filter((p) => p.type !== 'digital')))
      .catch(() => {})
      .finally(() => setLoaded(true));
    getAllSpecies().then(setSpecies).catch(() => {});
  }, []);

  const types = useMemo(() => Object.keys(TYPE_LABEL).filter((t) => products.some((p) => p.type === t)), [products]);
  const activeType = type && types.includes(type) ? type : types[0] ?? null;
  const visible = useMemo(() => products.filter((p) => p.type === activeType), [products, activeType]);
  const newest = useMemo(
    () => [...products].sort((a, b) => Date.parse(b.created_at ?? '') - Date.parse(a.created_at ?? ''))[0] ?? null,
    [products],
  );
  const biomeOf = (p: Product): BiomeId =>
    species.find((s) => s.id === p.unlock_species_id)?.biome ?? (p.unlock_category === 'air' ? 'skies' : p.unlock_category === 'land' ? 'savanna' : 'ocean');
  const heroImage = (p: Product) =>
    p.banner_image ?? species.find((s) => s.id === p.unlock_species_id)?.hero_image ?? p.images?.[0] ?? null;

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.h1}>Shop</Text>
        <CartButton />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + layout.tabBarSpace + 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {types.map((t) => {
            const on = t === activeType;
            return (
              <Pressable key={t} onPress={() => setType(t)} style={[styles.pill, on && styles.pillOn]}>
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{TYPE_LABEL[t]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {!loaded ? (
          <View style={styles.loading}>
            <Skeleton dark height={190} round={radius.xl} />
            <Skeleton dark height={22} width="40%" style={{ marginTop: 18 }} />
            <Skeleton dark height={120} round={radius.lg} />
            <Skeleton dark height={120} round={radius.lg} />
          </View>
        ) : null}

        {newest ? (
          <Pressable style={styles.hero} onPress={() => router.push(`/product/${newest.id}`)}>
            <BannerArt uri={heroImage(newest)} biome={biomeOf(newest)} />
            <LinearGradient colors={['rgba(10,25,41,0)', 'rgba(10,25,41,0.85)']} style={StyleSheet.absoluteFill} />
            <View style={styles.newTag}>
              <Text style={styles.newTagText}>New</Text>
            </View>
            <View style={styles.heroBody}>
              <Text style={styles.heroTitle}>{newest.title}</Text>
              {newest.tagline ? <Text style={styles.heroTagline}>{newest.tagline}</Text> : null}
            </View>
          </Pressable>
        ) : null}

        {SECTIONS.map((sec) => {
          const items = visible.filter((p) => (p.collection ?? 'classic') === sec.id);
          if (items.length === 0) return null;
          return (
            <View key={sec.id} style={styles.section}>
              <Text style={styles.h2}>{sec.title}</Text>
              <Text style={styles.blurb}>{sec.blurb}</Text>
              {items.map((p) => (
                <BannerCard key={p.id} product={p} image={heroImage(p)} biome={biomeOf(p)} />
              ))}
            </View>
          );
        })}

        {products.length > 0 && visible.length === 0 ? <Text style={styles.empty}>Nothing here yet.</Text> : null}
      </ScrollView>
    </View>
  );
}

/** The banner photo, or the habitat painting when there is none or it fails to load. */
function BannerArt({ uri, biome }: { uri: string | null; biome: BiomeId }) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) return <Image source={SCENES[biome]} style={StyleSheet.absoluteFillObject} resizeMode="cover" />;
  return <FadeImage source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" onError={() => setFailed(true)} />;
}

// Only real product shots (cut-outs uploaded under products/ by
// tools/photos/set-product-image.mjs) sit on the banner. Until those exist a
// product's first image is a wildlife photo, which would cover the animal.
const isProductShot = (url: string | undefined) => !!url && url.includes('/animal-photos/products/');

function BannerCard({ product, image, biome }: { product: Product; image: string | null; biome: BiomeId }) {
  const colours = product.swatches?.length || product.variants?.length || 0;
  const shot = product.images?.[0];
  return (
    <Pressable style={styles.card} onPress={() => router.push(`/product/${product.id}`)}>
      <BannerArt uri={image} biome={biome} />
      <LinearGradient colors={['rgba(10,25,41,0.85)', 'rgba(10,25,41,0.15)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {product.title}
        </Text>
        {colours > 0 ? <Text style={styles.cardSub}>{colours} colour{colours === 1 ? '' : 's'}</Text> : null}
      </View>
      {shot && shot !== image && isProductShot(shot) ? (
        <FadeImage source={{ uri: shot }} style={styles.cardProduct} resizeMode="contain" />
      ) : null}
      {product.collection === 'off_season' ? (
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>Off season</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingBottom: 6 },
  h1: { fontFamily: font.display, fontSize: 30, color: colors.onDark },
  pills: { gap: 8, paddingHorizontal: 22, paddingVertical: 10 },
  pill: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: 'rgba(255,233,210,0.1)' },
  pillOn: { backgroundColor: colors.sand },
  pillText: { fontFamily: font.black, fontSize: 13.5, color: colors.onDarkSoft },
  pillTextOn: { color: colors.night2 },
  hero: { height: 190, marginHorizontal: 22, marginTop: 6, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.night3 },
  newTag: { position: 'absolute', top: 14, left: 14, backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  newTagText: { fontFamily: font.black, fontSize: 11.5, color: colors.ink },
  heroBody: { position: 'absolute', left: 18, right: 18, bottom: 16 },
  heroTitle: { fontFamily: font.display, fontSize: 24, color: colors.onDark },
  heroTagline: { fontFamily: font.bold, fontSize: 13, color: colors.onDarkSoft, marginTop: 2 },
  section: { paddingHorizontal: 22, marginTop: 24, gap: 12 },
  h2: { fontFamily: font.black, fontSize: 20, color: colors.onDark },
  blurb: { fontFamily: font.semibold, fontSize: 13, color: colors.onDarkFaint, marginTop: -6 },
  card: { height: 120, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.night3, flexDirection: 'row' },
  cardBody: { flex: 1, padding: 16, justifyContent: 'center' },
  cardTitle: { fontFamily: font.black, fontSize: 22, color: colors.onDark },
  cardSub: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDarkSoft, marginTop: 3 },
  cardProduct: { width: 110, height: 110, alignSelf: 'center', marginRight: 6 },
  ribbon: { position: 'absolute', top: 12, right: -30, width: 120, transform: [{ rotate: '35deg' }], backgroundColor: colors.terracotta, paddingVertical: 3 },
  ribbonText: { fontFamily: font.black, fontSize: 10.5, color: colors.onDark, textAlign: 'center' },
  loading: { paddingHorizontal: 22, marginTop: 6, gap: 12 },
  empty: { fontFamily: font.bold, color: colors.onDarkFaint, textAlign: 'center', paddingVertical: 24 },
});
