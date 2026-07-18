import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RarityBadge } from '@/components/RarityBadge';
import { getAdoption, getAnimal } from '@/api';
import { shortDate } from '@/format';
import { colors, font, radius } from '@/theme';
import type { Adoption, Animal } from '@/types';

export default function AnimalProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [adoption, setAdoption] = useState<Adoption | null>(null);

  useEffect(() => {
    getAnimal(String(id)).then(setAnimal).catch(() => {});
    getAdoption(String(id)).then(setAdoption).catch(() => {});
  }, [id]);

  if (!animal) {
    return <View style={styles.fill} />;
  }
  const sp = animal.species;

  return (
    <View style={styles.fill}>
      <View style={styles.hero}>
        {animal.hero_image ? (
          <Image source={{ uri: animal.hero_image }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
        ) : (
          <Text style={styles.heroText}>( {animal.name} hero photo )</Text>
        )}
        <LinearGradient colors={['rgba(20,37,26,0)', 'rgba(14,24,16,0.85)']} style={styles.heroFade} />
        <Pressable style={[styles.back, { top: insets.top + 6 }]} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.heroBody}>
          <View style={{ flexDirection: 'row', gap: 7, marginBottom: 9 }}>
            <RarityBadge rarity={animal.rarity} />
            {sp?.iucn_status ? (
              <View style={styles.iucn}>
                <Text style={styles.iucnText}>{sp.iucn_status} · IUCN</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.name}>{animal.name}</Text>
          <Text style={styles.species}>
            {sp?.common_name} · <Text style={{ fontStyle: 'italic' }}>{sp?.scientific_name}</Text>
            {adoption ? ` · Adopted ${shortDate(adoption.adopted_at)}` : ''}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 30, gap: 12 }}>
        <Pressable style={styles.journeyCard} onPress={() => router.push(`/journey/${animal.id}`)}>
          <LinearGradient colors={['#155066', '#0E3140']} style={StyleSheet.absoluteFill} />
          <Text style={styles.journeyTitle}>Her journey so far</Text>
          <Text style={styles.journeySub}>
            {animal.total_km.toLocaleString()} km · {animal.total_days} days tracked
          </Text>
          <View style={styles.replayPill}>
            <Text style={styles.replayText}>Replay journey ▸</Text>
          </View>
        </Pressable>

        {(sp?.fun_facts ?? []).length > 0 && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {sp!.fun_facts.slice(0, 2).map((fact, i) => (
              <View key={i} style={styles.factCard}>
                <Text style={styles.factLabel}>FUN FACT</Text>
                <Text style={styles.factText}>{fact}</Text>
              </View>
            ))}
          </View>
        )}

        <Pressable style={styles.linkRow} onPress={() => sp && router.push(`/species/${sp.id}`)}>
          <View>
            <Text style={styles.linkTitle}>About {sp?.common_name?.toLowerCase()}</Text>
            <Text style={styles.linkSub}>Habitat, diet, threats & range</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <View style={styles.donate}>
          <View style={styles.donateBadge}>
            <Text style={styles.donateBadgeText}>€5</Text>
          </View>
          <Text style={styles.donateText}>
            of your purchase funds conservation where {animal.name} was tagged
            {animal.tagged_place ? ` (${animal.tagged_place})` : ''}.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  hero: { height: 300, backgroundColor: colors.night3, alignItems: 'center', justifyContent: 'center' },
  heroText: { fontFamily: 'monospace', fontSize: 11, color: '#6E8A72' },
  heroFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 },
  back: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(14,24,16,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  heroBody: { position: 'absolute', left: 22, right: 22, bottom: 16 },
  iucn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.terracotta },
  iucnText: { fontFamily: font.extrabold, fontSize: 10.5, letterSpacing: 1, color: '#FBF7ED' },
  name: { fontFamily: font.black, fontSize: 34, color: '#F7F2E7' },
  species: { fontFamily: font.bold, fontSize: 13.5, color: colors.onDarkSoft, marginTop: 5 },
  journeyCard: { height: 148, borderRadius: radius.lg, overflow: 'hidden', padding: 16, justifyContent: 'center' },
  journeyTitle: { fontFamily: font.black, fontSize: 16, color: '#F7F2E7' },
  journeySub: { fontFamily: font.bold, fontSize: 12, color: '#9FC4CE', marginTop: 4 },
  replayPill: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.sand,
  },
  replayText: { fontFamily: font.black, fontSize: 12.5, color: colors.card2 },
  factCard: { flex: 1, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', padding: 14 },
  factLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.5, color: colors.faint },
  factText: { fontFamily: font.bold, fontSize: 13, color: colors.ink, marginTop: 6, lineHeight: 19 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(34,48,30,0.08)',
    padding: 16,
  },
  linkTitle: { fontFamily: font.black, fontSize: 14.5, color: colors.ink },
  linkSub: { fontFamily: font.semibold, fontSize: 12, color: colors.muted, marginTop: 2 },
  chev: { fontFamily: font.bold, fontSize: 22, color: colors.faint },
  donate: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.md, backgroundColor: colors.primary, padding: 16 },
  donateBadge: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(247,242,231,0.15)', alignItems: 'center', justifyContent: 'center' },
  donateBadgeText: { fontFamily: font.black, fontSize: 15, color: colors.sand },
  donateText: { flex: 1, fontFamily: font.bold, fontSize: 12.5, color: colors.sandDim, lineHeight: 18 },
});
