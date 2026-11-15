import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getMyAnimals, getMyGlobePoints, getProductForSpecies } from '@/api';
import type { GlobePoint } from '@/api';
import { Globe } from '@/components/Globe';
import { MapSettingsSheet } from '@/components/MapSettingsSheet';
import { FadeInUp } from '@/components/FadeInUp';
import { SpeciesCarousel } from '@/components/SpeciesCarousel';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { unlockedSkins } from '@/impact';
import { effectiveSkin, globeBasemap, MAP_SKINS } from '@/mapSkins';
import { usePrefs } from '@/prefs';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/art/LogoMark';
import { colors, font, layout } from '@/theme';
import type { Adoption, Species } from '@/types';
import { useImpactProgress } from '@/useImpactProgress';

export default function Home() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [points, setPoints] = useState<GlobePoint[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [spin, setSpin] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  // A premium skin applies only while its biome stays at level 2+.
  const { progress } = useImpactProgress();
  const unlocked = useMemo(() => unlockedSkins(progress), [progress]);
  const { mapSkin, hideInactive } = usePrefs();
  const skin = MAP_SKINS[effectiveSkin(mapSkin, unlocked)];

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getMyAnimals(), getMyGlobePoints().catch(() => [])])
        .then(([rows, pts]) => {
          if (!active) return;
          setAdoptions(rows);
          setPoints(pts);
        })
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  const [species, setSpecies] = useState<Species[]>([]);
  const [selectedSpecies, setSelectedSpecies] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    getAllSpecies().then(setSpecies).catch(() => {});
  }, []);

  // Species you follow, and the animal to fly to for each (most recent first).
  const animalBySpecies = useMemo(() => {
    const m = new Map<string, string>();
    for (const ad of adoptions) {
      const sid = ad.animal?.species_id;
      if (sid && !m.has(sid)) m.set(sid, ad.animal_id);
    }
    return m;
  }, [adoptions]);
  const owned = useMemo(() => new Set(animalBySpecies.keys()), [animalBySpecies]);

  // Default selection: your most recent species, else the first one.
  useEffect(() => {
    if (selectedSpecies || species.length === 0 || !loaded) return;
    setSelectedSpecies(adoptions[0]?.animal?.species_id ?? species[0].id);
  }, [species, adoptions, loaded, selectedSpecies]);

  const selected = species.find((s) => s.id === selectedSpecies) ?? null;
  const focusAnimalId = selected ? animalBySpecies.get(selected.id) : undefined;

  // `status` arrives with migration 0008; until then nothing is known to be inactive.
  const visiblePoints = useMemo(
    () => (hideInactive ? points.filter((p) => !p.status || p.status === 'active') : points),
    [points, hideInactive],
  );

  function onShare() {
    const n = adoptions.length;
    Share.share({
      message: n > 0 ? `I'm following ${n} real wild animal${n === 1 ? '' : 's'} on Wanderwild` : 'Follow real wild animals on Wanderwild',
    }).catch(() => {});
  }

  async function trackFirst(s: Species) {
    setOpening(true);
    try {
      const product = await getProductForSpecies(s.id);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={styles.fill}>
      {/* Full-screen globe */}
      <View style={StyleSheet.absoluteFill}>
        <Globe
          points={visiblePoints}
          glyphFor={(p) => {
            const s = species.find((x) => x.id === p.species_id);
            return glyphKeyFor(s?.common_name ?? '', p.category);
          }}
          onSelect={(id) => {
            // Hand the fly-in position over so tracking opens where the globe zoomed to.
            const p = points.find((x) => x.animal_id === id);
            router.push(p?.lat != null && p?.lng != null ? `/journey/${id}?lat=${p.lat}&lng=${p.lng}` : `/journey/${id}`);
          }}
          styleURL={skin.styleURL}
          basemap={globeBasemap(skin)}
          logoTop={insets.top + 64}
          projection={skin.projection}
          spin={spin}
          focusAnimalId={focusAnimalId}
        />
      </View>

      {/* Header (overlay): scan · brand · my animals */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable style={styles.iconBtn} onPress={() => router.push('/scan')} accessibilityLabel="Scan a code">
          <Icon name="scan" size={20} color={colors.onDark} />
        </Pressable>
        <View style={styles.brand}>
          <LogoMark size={26} />
          <Text style={styles.title}>Wanderwild</Text>
        </View>
        <Pressable style={styles.iconBtn} onPress={() => router.push('/my-animals')} accessibilityLabel="My animals">
          <Icon name="list" size={20} color={colors.onDark} />
        </Pressable>
      </View>

      {/* Right-edge buttons: map settings + share */}
      <View style={[styles.sideBtns, { top: insets.top + 8 + 52 }]}>
        <Pressable style={styles.iconBtn} onPress={() => setSheetOpen(true)} accessibilityLabel="Map settings">
          <Icon name="layers" size={20} color={colors.onDark} />
        </Pressable>
        <Pressable style={styles.iconBtn} onPress={onShare} accessibilityLabel="Share">
          <Icon name="share" size={20} color={colors.onDark} />
        </Pressable>
      </View>

      {/* Footer (overlay) */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + layout.tabBarSpace }]} pointerEvents="box-none">
        {/* One slot above the wheel: the species name if you follow it, else the
            "Track your first" pill. It swaps in with a quick rise on every change. */}
        <View style={styles.slot} pointerEvents="box-none">
          {selected ? (
            <FadeInUp key={selected.id} delay={0}>
              {owned.has(selected.id) ? (
                <Text style={styles.speciesLabel} numberOfLines={1}>
                  {selected.common_name}
                </Text>
              ) : (
                <Pressable style={[styles.cta, opening && { opacity: 0.6 }]} disabled={opening} onPress={() => trackFirst(selected)}>
                  <Text style={styles.ctaText} numberOfLines={1}>
                    Track your first {selected.common_name}
                  </Text>
                  <SpeciesGlyph glyph={glyphKeyFor(selected.common_name, selected.category)} size={24} color={colors.onDark} bg={colors.primary} />
                </Pressable>
              )}
            </FadeInUp>
          ) : null}
        </View>
        <SpeciesCarousel species={species} owned={owned} selectedId={selectedSpecies} onSelect={setSelectedSpecies} />
      </View>

      <MapSettingsSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} unlocked={unlocked} spin={spin} onSpinChange={setSpin} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sideBtns: { position: 'absolute', right: 20, gap: 10, zIndex: 2 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  title: {
    fontFamily: font.black,
    fontSize: 20,
    color: colors.onDark,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(10,25,41,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  slot: { height: 58, justifyContent: 'flex-end', alignItems: 'center', alignSelf: 'stretch' },
  speciesLabel: {
    fontFamily: font.black,
    fontSize: 17,
    color: colors.onDark,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
    marginBottom: 4,
    paddingHorizontal: 40,
  },
  cta: {
    flexDirection: 'row',
    gap: 8,
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginBottom: 12,
    maxWidth: '86%',
  },
  ctaText: { fontFamily: font.black, fontSize: 15, color: colors.onDark },
});
