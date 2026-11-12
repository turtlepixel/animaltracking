import React, { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { RarityBadge } from '@/components/RarityBadge';
import { getMyAnimals } from '@/api';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { colors, font, radius } from '@/theme';
import type { Adoption, SpeciesCategory } from '@/types';

const FILTERS: (SpeciesCategory | 'all')[] = ['all', 'sea', 'land', 'air'];
const COLLECTION_TARGET = 24;

export default function MyAnimals() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyAnimals()
        .then((r) => active && setAdoptions(r))
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  const visible = useMemo(
    () => adoptions.filter((a) => filter === 'all' || a.animal?.species?.category === filter),
    [adoptions, filter],
  );
  const lockedCount = Math.max(0, Math.min(6, COLLECTION_TARGET - adoptions.length));

  if (loaded && adoptions.length === 0) {
    return (
      <View style={[styles.fill, styles.empty, { paddingTop: insets.top }]}>
        <Pressable style={[styles.emptyBack, { top: insets.top + 8 }]} onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
          <Icon name="back" size={22} color={colors.ink} />
        </Pressable>
        <View style={styles.emptyCard}>
          <Text style={styles.qMark}>?</Text>
          <Text style={styles.emptyCardLabel}>CARD № 001</Text>
        </View>
        <Text style={styles.emptyTitle}>No animals yet</Text>
        <Text style={styles.emptySub}>
          Scan the code on any Wanderwild keepsake to meet your first animal — you never know who
          you'll get.
        </Text>
        <Button label="Scan a code" onPress={() => router.push('/scan')} style={{ marginTop: 24 }} />
      </View>
    );
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
            <Icon name="back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={styles.h1}>My animals</Text>
        </View>
        <Text style={styles.count}>
          {adoptions.length} of {COLLECTION_TARGET} discovered
        </Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${(adoptions.length / COLLECTION_TARGET) * 100}%` }]} />
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const on = filter === f;
          return (
            <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>
                {f[0].toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {visible.map((ad) => {
          const rarity = ad.rarity_revealed ?? ad.animal?.rarity;
          return (
          <Pressable key={ad.id} style={styles.gridCard} onPress={() => router.push(`/journey/${ad.animal_id}`)}>
            <View style={styles.gridPhoto}>
              {ad.animal?.hero_image ? (
                <FadeImage source={{ uri: ad.animal.hero_image }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
              ) : null}
              {rarity && rarity !== 'common' ? (
                <RarityBadge rarity={rarity} compact style={styles.gridBadge} />
              ) : null}
            </View>
            <View style={{ padding: 9 }}>
              <Text style={styles.gridName}>{ad.animal?.name}</Text>
              <Text style={styles.gridSpecies}>
                {ad.animal?.species?.common_name} · {ad.animal?.species?.category}
              </Text>
            </View>
          </Pressable>
          );
        })}
        {filter === 'all' &&
          Array.from({ length: lockedCount }).map((_, i) => (
            <View key={`lock-${i}`} style={styles.lockedCard}>
              <Text style={styles.lockedQ}>?</Text>
              <Text style={styles.lockedNo}>№ {String(adoptions.length + i + 1).padStart(3, '0')}</Text>
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const GAP = 12;
const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 22 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { fontFamily: font.black, fontSize: 34, lineHeight: 36, color: colors.ink },
  h1: { fontFamily: font.display, fontSize: 30, color: colors.ink },
  count: { fontFamily: font.extrabold, fontSize: 12.5, color: colors.muted, paddingBottom: 6 },
  progressTrack: { height: 7, borderRadius: 999, backgroundColor: colors.sand, marginHorizontal: 22, marginTop: 10 },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: colors.primary },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 22, marginTop: 16 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.12)',
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: font.extrabold, fontSize: 13, color: colors.inkSoft },
  chipTextOn: { color: colors.onDark },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    padding: 22,
    paddingBottom: 40,
  },
  gridCard: {
    width: `${(100 - 12) / 3}%`,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.1)',
    overflow: 'hidden',
  },
  gridPhoto: { height: 84, backgroundColor: colors.sandDim },
  gridBadge: { position: 'absolute', top: 6, right: 6 },
  gridName: { fontFamily: font.black, fontSize: 13, color: colors.ink },
  gridSpecies: { fontFamily: font.bold, fontSize: 9.5, color: colors.faint, marginTop: 1 },
  lockedCard: {
    width: `${(100 - 12) / 3}%`,
    height: 141,
    borderRadius: radius.md,
    backgroundColor: colors.sand,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(27,42,65,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lockedQ: { fontFamily: font.black, fontSize: 26, color: '#B9B29B' },
  lockedNo: { fontFamily: font.extrabold, fontSize: 10, color: colors.faint },
  emptyBack: { position: 'absolute', left: 22 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 44 },
  emptyCard: {
    width: 140,
    height: 186,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(27,42,65,0.22)',
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    transform: [{ rotate: '-4deg' }],
  },
  qMark: { fontFamily: font.black, fontSize: 44, color: '#C6BEA4' },
  emptyCardLabel: { fontFamily: font.extrabold, fontSize: 10.5, letterSpacing: 1.5, color: colors.faint },
  emptyTitle: { fontFamily: font.black, fontSize: 23, color: colors.ink, marginTop: 28 },
  emptySub: { fontFamily: font.semibold, fontSize: 14.5, color: colors.muted, textAlign: 'center', lineHeight: 22, marginTop: 10 },
});
