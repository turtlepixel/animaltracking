import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSpecies } from '@/api';
import { Icon } from '@/components/Icon';
import { DetailSkeleton } from '@/components/Skeleton';
import { colors, font, radius } from '@/theme';
import type { Species } from '@/types';

const IUCN_SCALE = ['LC', 'NT', 'VU', 'EN', 'CR'];

export default function SpeciesGuide() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [sp, setSp] = useState<Species | null>(null);

  useEffect(() => {
    getSpecies(String(id)).then(setSp).catch(() => {});
  }, [id]);

  if (!sp) return <DetailSkeleton />;

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 6 }]}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Icon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.eyebrow}>SPECIES GUIDE</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 30, gap: 13 }}>
        <View>
          <Text style={styles.name}>{sp.common_name}</Text>
          <Text style={styles.sci}>{sp.scientific_name}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>CONSERVATION STATUS</Text>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 10 }}>
            {IUCN_SCALE.map((s) => {
              const on = sp.iucn_status === s;
              return (
                <View key={s} style={[styles.iucnCell, on && styles.iucnCellOn]}>
                  <Text style={[styles.iucnText, on && styles.iucnTextOn]}>{s}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Info label="HABITAT" value={sp.habitat} />
          <Info label="DIET" value={sp.diet} />
        </View>

        {sp.range_description ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>RANGE</Text>
            <Text style={styles.rangeText}>{sp.range_description}</Text>
          </View>
        ) : null}

        {sp.threats.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>MAIN THREATS</Text>
            <View style={{ gap: 9, marginTop: 10 }}>
              {sp.threats.map((t) => (
                <View key={t.name} style={styles.threatRow}>
                  <Text style={styles.threatName}>{t.name}</Text>
                  <View style={styles.threatTrack}>
                    <View style={[styles.threatFill, { width: `${t.severity}%` }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {sp.conservation_notes ? (
          <View style={styles.notes}>
            <Text style={styles.notesLabel}>CONSERVATION</Text>
            <Text style={styles.notesText}>{sp.conservation_notes}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={[styles.card, { flex: 1 }]}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.infoText}>{value ?? '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(27,42,65,0.1)', alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bold, fontSize: 26, color: colors.ink, marginTop: -4 },
  eyebrow: { fontFamily: font.black, fontSize: 11, letterSpacing: 2.5, color: colors.faint },
  name: { fontFamily: font.display, fontSize: 27, color: colors.ink },
  sci: { fontFamily: font.semibold, fontSize: 14, fontStyle: 'italic', color: colors.muted, marginTop: 2 },
  card: { borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(27,42,65,0.08)', padding: 15 },
  cardLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.5, color: colors.faint },
  iucnCell: { flex: 1, height: 34, borderRadius: 9, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' },
  iucnCellOn: { backgroundColor: colors.terracotta },
  iucnText: { fontFamily: font.extrabold, fontSize: 11, color: colors.faint },
  iucnTextOn: { color: colors.card, fontFamily: font.black },
  infoText: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, marginTop: 6, lineHeight: 18 },
  rangeText: { fontFamily: font.bold, fontSize: 12.5, color: colors.ink, marginTop: 6, lineHeight: 18 },
  threatRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  threatName: { flex: 1, fontFamily: font.bold, fontSize: 13, color: colors.ink },
  threatTrack: { width: 90, height: 6, borderRadius: 999, backgroundColor: colors.sand },
  threatFill: { height: '100%', borderRadius: 999, backgroundColor: colors.terracotta },
  notes: { borderRadius: radius.md, backgroundColor: colors.primary, padding: 16 },
  notesLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.5, color: colors.onDarkSoft },
  notesText: { fontFamily: font.bold, fontSize: 13, color: colors.sandDim, marginTop: 8, lineHeight: 19 },
});
