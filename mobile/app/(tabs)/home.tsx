import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals } from '@/api';
import { colors, font } from '@/theme';
import type { Adoption } from '@/types';

export default function Home() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyAnimals()
        .then((rows) => active && setAdoptions(rows))
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  const hasAny = adoptions.length > 0;

  return (
    <LinearGradient colors={[colors.night, colors.night3]} style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={{ width: 40 }} />
        <Text style={styles.title}>Animals</Text>
        <Pressable style={styles.iconBtn} onPress={() => router.push('/scan')}>
          <Text style={styles.plus}>＋</Text>
        </Pressable>
      </View>

      <View style={styles.globeWrap}>
        <LinearGradient
          colors={['#2E6150', '#0F2A20', '#081812']}
          start={{ x: 0.3, y: 0.2 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.globe}
        >
          {adoptions.slice(0, 6).map((ad, i) => {
            const angle = (i / 6) * Math.PI * 2;
            const R = 120;
            return (
              <View
                key={ad.id}
                style={[
                  styles.pin,
                  { left: 140 + Math.cos(angle) * R - 6, top: 140 + Math.sin(angle) * R - 6 },
                ]}
              />
            );
          })}
        </LinearGradient>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 96 }]}>
        {hasAny ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 6 }}>
            {adoptions.map((ad) => (
              <Pressable key={ad.id} style={styles.chip} onPress={() => router.push(`/animal/${ad.animal_id}`)}>
                <Text style={styles.chipName}>{ad.animal?.name ?? '—'}</Text>
                <Text style={styles.chipSpecies}>{ad.animal?.species?.common_name ?? ''}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : loaded ? (
          <Pressable style={styles.cta} onPress={() => router.push('/scan')}>
            <Text style={styles.ctaText}>Track your first animal</Text>
          </Pressable>
        ) : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { fontFamily: font.black, fontSize: 20, color: '#F7F2E7' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(232,223,200,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { color: colors.sand, fontSize: 22, fontFamily: font.bold, marginTop: -2 },
  globeWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  globe: {
    width: 300,
    height: 300,
    borderRadius: 150,
    shadowColor: '#7FA86A',
    shadowOpacity: 0.3,
    shadowRadius: 40,
  },
  pin: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gold },
  footer: { paddingHorizontal: 28, gap: 14 },
  chip: {
    minWidth: 120,
    borderRadius: 16,
    backgroundColor: 'rgba(232,223,200,0.1)',
    padding: 14,
  },
  chipName: { fontFamily: font.black, fontSize: 15, color: '#F7F2E7' },
  chipSpecies: { fontFamily: font.bold, fontSize: 11, color: colors.onDarkFaint, marginTop: 2 },
  cta: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(232,223,200,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontFamily: font.extrabold, fontSize: 15, color: colors.sand },
});
