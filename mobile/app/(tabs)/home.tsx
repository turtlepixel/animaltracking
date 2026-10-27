import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getMyAnimals, getMyGlobePoints, getProductForSpecies } from '@/api';
import type { GlobePoint } from '@/api';
import { Globe, type GlobeProjection } from '@/components/Globe';
import { SpeciesCarousel } from '@/components/SpeciesCarousel';
import { colors, font, layout } from '@/theme';
import type { Adoption, Species } from '@/types';

const VIEWS: Record<string, { label: string; styleURL: string; projection: GlobeProjection }> = {
  satellite: { label: 'Satellite', styleURL: 'mapbox://styles/mapbox/satellite-streets-v12', projection: 'globe' },
  terrain: { label: 'Terrain', styleURL: 'mapbox://styles/mapbox/outdoors-v12', projection: 'globe' },
  flat: { label: 'Flat map', styleURL: 'mapbox://styles/mapbox/dark-v11', projection: 'mercator' },
};
const VIEW_KEYS = ['satellite', 'terrain', 'flat'] as const;

export default function Home() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [points, setPoints] = useState<GlobePoint[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [viewKey, setViewKey] = useState<string>('satellite');
  const [spin, setSpin] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const cfg = VIEWS[viewKey];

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
          points={points}
          onSelect={(id) => router.push(`/journey/${id}`)}
          styleURL={cfg.styleURL}
          projection={cfg.projection}
          spin={spin}
          focusAnimalId={focusAnimalId}
        />
      </View>

      {/* Header (overlay) */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={{ width: 40 }} />
        <Text style={styles.title}>Animals</Text>
        <Pressable style={styles.iconBtn} onPress={() => router.push('/scan')}>
          <Text style={styles.plus}>＋</Text>
        </Pressable>
      </View>

      {/* Layers / view button — floats just below the + */}
      <Pressable
        style={[styles.iconBtn, styles.layersBtn, { top: insets.top + 8 + 48 }]}
        onPress={() => setSheetOpen(true)}
      >
        <Text style={styles.layersIcon}>◉</Text>
      </Pressable>

      {/* Footer (overlay) */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + layout.tabBarSpace }]} pointerEvents="box-none">
        {selected && !owned.has(selected.id) ? (
          <Pressable style={[styles.cta, opening && { opacity: 0.6 }]} disabled={opening} onPress={() => trackFirst(selected)}>
            <Text style={styles.ctaText} numberOfLines={1}>
              Track your first {selected.common_name}
            </Text>
          </Pressable>
        ) : null}
        {selected ? (
          <Text style={styles.speciesLabel} numberOfLines={1}>
            {selected.common_name}
          </Text>
        ) : null}
        <SpeciesCarousel species={species} owned={owned} selectedId={selectedSpecies} onSelect={setSelectedSpecies} />
      </View>

      {/* View switcher sheet */}
      <Modal transparent visible={sheetOpen} animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.grab} />
          <Text style={styles.sheetTitle}>Globe view</Text>
          <View style={styles.segRow}>
            {VIEW_KEYS.map((k) => {
              const on = viewKey === k;
              return (
                <Pressable key={k} style={[styles.seg, on && styles.segOn]} onPress={() => setViewKey(k)}>
                  <Text style={[styles.segText, on && styles.segTextOn]}>{VIEWS[k].label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable style={styles.toggleRow} onPress={() => setSpin((s) => !s)}>
            <Text style={styles.toggleLabel}>Auto-spin</Text>
            <View style={[styles.switch, spin && styles.switchOn]}>
              <View style={[styles.knob, spin && styles.knobOn]} />
            </View>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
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
    color: '#F7F2E7',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(14,24,16,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { color: colors.sand, fontSize: 22, fontFamily: font.bold, marginTop: -2 },
  layersBtn: { position: 'absolute', right: 20, zIndex: 2 },
  layersIcon: { color: colors.sand, fontSize: 18, marginTop: -1 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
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

  // View sheet
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: '#152420',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingTop: 12,
  },
  grab: { width: 40, height: 5, borderRadius: 999, backgroundColor: 'rgba(232,223,200,0.25)', alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { fontFamily: font.black, fontSize: 16, color: '#F7F2E7', marginBottom: 14 },
  segRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  seg: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(232,223,200,0.08)',
    alignItems: 'center',
  },
  segOn: { backgroundColor: colors.sand },
  segText: { fontFamily: font.extrabold, fontSize: 13, color: colors.onDarkFaint },
  segTextOn: { color: '#1B2A16' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    marginTop: 6,
  },
  toggleLabel: { fontFamily: font.extrabold, fontSize: 14, color: '#F7F2E7' },
  switch: { width: 48, height: 28, borderRadius: 999, backgroundColor: 'rgba(232,223,200,0.18)', padding: 3, justifyContent: 'center' },
  switchOn: { backgroundColor: colors.primary },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#F7F2E7' },
  knobOn: { alignSelf: 'flex-end' },
});
