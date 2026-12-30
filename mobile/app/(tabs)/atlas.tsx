import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getMyAnimals, getMyGlobePoints, getProductForSpecies } from '@/api';
import type { GlobePoint } from '@/api';
import { atTodaysPlace } from '@/globeReplay';
import { Globe } from '@/components/Globe';
import { MapSettingsSheet } from '@/components/MapSettingsSheet';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { FadeInUp } from '@/components/FadeInUp';
import { RoundButton } from '@/components/RoundButton';
import { SpeciesCarousel } from '@/components/SpeciesCarousel';
import { glyphKeyFor } from '@/speciesGlyph';
import { unlockedSkins } from '@/impact';
import { effectiveSkin, globeBasemap, MAP_SKINS } from '@/mapSkins';
import { usePrefs } from '@/prefs';
import { Icon } from '@/components/Icon';
import { biomeLabel } from '@/biomes';
import { colors, edge, font, layout, line } from '@/theme';
import type { Adoption, Species } from '@/types';
import { useImpactProgress } from '@/useImpactProgress';

export default function Atlas() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [points, setPoints] = useState<GlobePoint[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [spin, setSpin] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  // A premium skin applies only while its biome stays at level 2+.
  const { progress, replays } = useImpactProgress();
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
    getAllSpecies()
      .then(setSpecies)
      .catch(() => {});
  }, []);

  // Species you follow, and the animal to fly to for each (most recent first).
  const animalBySpecies = useMemo(() => {
    const m = new Map<string, { id: string; name: string }>();
    for (const ad of adoptions) {
      const sid = ad.animal?.species_id;
      if (sid && !m.has(sid)) m.set(sid, { id: ad.animal_id, name: ad.animal?.name ?? 'your animal' });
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
  const followed = selected ? animalBySpecies.get(selected.id) : undefined;
  // The whole globe first; it turns to an animal once you browse species.
  const focusAnimalId = browsing ? followed?.id : undefined;

  // `status` arrives with migration 0008; until then nothing is known to be inactive.
  const visiblePoints = useMemo(() => {
    // Your animals sit where they are today in their replay, never at the end of the record.
    const today = atTodaysPlace(points, new Map([...replays].map(([id, r]) => [id, r.replay])));
    return hideInactive ? today.filter((p) => !p.status || p.status === 'active') : today;
  }, [points, replays, hideInactive]);

  function onShare() {
    const n = adoptions.length;
    Share.share({
      message: n > 0 ? `I'm following ${n} real wild animal${n === 1 ? '' : 's'} on Wanderling` : 'Follow real wild animals on Wanderling',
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
            // Hand the position over so tracking opens on the side of the globe this one turned to.
            const p = visiblePoints.find((x) => x.animal_id === id);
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

      {/* Top: the title with how many animals you follow, and the map buttons. */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
        <View style={styles.titlePill}>
          <Icon name="globe" size={20} color={colors.primary} />
          <Text style={styles.title}>Atlas</Text>
          {adoptions.length > 0 ? <Text style={styles.count}>{adoptions.length}</Text> : null}
        </View>
        <RoundButton icon="more" accessibilityLabel="Map settings and sharing" onPress={() => setSheetOpen(true)} />
      </View>

      {/* Bottom: one "Browse species" button; the species wheel slides up only when asked for, so the globe stays clear. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + layout.tabBarSpace - 4 }]} pointerEvents="box-none">
        {!browsing ? (
          <Pressable onPress={() => setBrowsing(true)} style={styles.browse} accessibilityRole="button">
            <Icon name="search" size={18} color={colors.ink} />
            <Text style={styles.browseText}>Browse species</Text>
          </Pressable>
        ) : (
          <FadeInUp>
            <View style={styles.panelEdge}>
              <View style={styles.panel}>
                <View style={styles.panelHead}>
                  <Text style={styles.panelTitle}>Species</Text>
                  <Pressable onPress={() => setBrowsing(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close species">
                    <Icon name="close" size={20} color={colors.inkSoft} />
                  </Pressable>
                </View>
                <SpeciesCarousel species={species} owned={owned} selectedId={selectedSpecies} onSelect={setSelectedSpecies} />
                {selected ? (
                  <FadeInUp key={selected.id} delay={0}>
                    <View style={styles.selected}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.speciesName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                          {selected.common_name}
                        </Text>
                        {followed ? (
                          <Text style={styles.speciesSub} numberOfLines={1}>
                            You follow {followed.name}
                          </Text>
                        ) : selected.biome ? (
                          <Chip
                            size="sm"
                            tone={selected.biome}
                            label={`${biomeLabel(selected.biome)} · not collected yet`}
                            style={{ marginTop: 3 }}
                          />
                        ) : (
                          <Text style={styles.speciesSub}>Not collected yet</Text>
                        )}
                      </View>
                      {followed ? (
                        <Button size="sm" variant="secondary" label="Journey" onPress={() => router.push(`/journey/${followed.id}`)} />
                      ) : (
                        <Button size="sm" label="Find keepsake" loading={opening} onPress={() => trackFirst(selected)} />
                      )}
                    </View>
                  </FadeInUp>
                ) : null}
              </View>
            </View>
          </FadeInUp>
        )}
      </View>

      <MapSettingsSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        unlocked={unlocked}
        spin={spin}
        onSpinChange={setSpin}
        onShare={onShare}
      />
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
    paddingHorizontal: 18,
    zIndex: 2,
  },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 46,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderBottomWidth: 3,
    borderBottomColor: line,
  },
  title: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginRight: 6 },
  count: {
    fontFamily: font.display,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.tan,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  browse: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderBottomWidth: 3,
    borderBottomColor: line,
  },
  browseText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 2 },
  panelTitle: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12 },
  panelEdge: { borderRadius: 28, backgroundColor: line, paddingBottom: edge.width },
  panel: {
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: line,
    backgroundColor: colors.card,
    paddingTop: 8,
    paddingBottom: 12,
    overflow: 'hidden',
  },
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: line,
    marginTop: 4,
  },
  speciesName: { fontFamily: font.display, fontSize: 19, color: colors.ink },
  speciesSub: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft, marginTop: 1 },
});
