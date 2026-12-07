import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProductForSpecies, getSpecies } from '@/api';
import { biomeLabel } from '@/biomes';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { IucnScale } from '@/components/IucnScale';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { normalizeIucn } from '@/iucn';
import { colors, font, habitat, line } from '@/theme';
import type { Species } from '@/types';

/** The field guide to one species: where it lives, what it eats, how it's doing and what threatens it. */
export default function SpeciesGuide() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [sp, setSp] = useState<Species | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    getSpecies(String(id))
      .then(setSp)
      .catch(() => {});
  }, [id]);

  if (!sp) return <DetailSkeleton />;

  const t = habitat[sp.biome ?? 'other'];
  const threats = [...(sp.threats ?? [])].sort((a, b) => b.severity - a.severity);

  async function keepsake() {
    if (!sp) return;
    setOpening(true);
    try {
      const product = await getProductForSpecies(sp.id);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        {/* Photo with the back button over it */}
        <View style={[styles.hero, { height: insets.top + 250, backgroundColor: t.tint }]}>
          {sp.hero_image ? <FadeImage source={{ uri: sp.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          <RoundButton
            icon="back"
            accessibilityLabel="Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))}
            style={{ position: 'absolute', top: insets.top + 10, left: 16 }}
          />
        </View>

        <View style={styles.body}>
          <Text style={styles.kicker}>Species guide</Text>
          <Text style={styles.name}>{sp.common_name}</Text>
          {sp.scientific_name ? <Text style={styles.sci}>{sp.scientific_name}</Text> : null}
          {sp.biome ? <Chip tone={sp.biome} icon="leaf" label={biomeLabel(sp.biome)} style={{ marginTop: 10 }} /> : null}

          <View style={styles.facts}>
            <Fact icon="wave" label="Lives in" value={sp.habitat} bg={habitat.ocean.tint} ink={habitat.ocean.ink} />
            <Fact icon="leaf" label="Eats" value={sp.diet} bg={habitat.forest.tint} ink={habitat.forest.ink} />
          </View>

          <Card title="Conservation status" icon="shield">
            <IucnScale code={normalizeIucn(sp.iucn_status)} />
          </Card>

          {sp.range_description ? (
            <Card title="Where it roams" icon="route">
              <Text style={styles.text}>{sp.range_description}</Text>
            </Card>
          ) : null}

          {sp.fun_facts?.length ? (
            <View style={styles.fun}>
              <View style={styles.cardHead}>
                <Icon name="bulb" size={22} color={colors.goldInk} />
                <Text style={styles.cardTitle}>Did you know?</Text>
              </View>
              {sp.fun_facts.map((f) => (
                <Text key={f} style={styles.text}>
                  {f}
                </Text>
              ))}
            </View>
          ) : null}

          {threats.length > 0 ? (
            <Card title="Main threats" icon="info">
              <View style={{ gap: 12 }}>
                {threats.map((th) => (
                  <View key={th.name} style={{ gap: 6 }}>
                    <Text style={styles.threatName}>{th.name}</Text>
                    <ProgressBar value={th.severity / 100} color={colors.terracotta} track={colors.primaryTint} height={8} />
                  </View>
                ))}
              </View>
            </Card>
          ) : null}

          {sp.conservation_notes ? (
            <View style={[styles.notes, { backgroundColor: habitat.forest.tint, borderBottomColor: habitat.forest.main }]}>
              <View style={styles.cardHead}>
                <Icon name="leaf" size={22} color={habitat.forest.ink} />
                <Text style={[styles.cardTitle, { color: habitat.forest.ink }]}>How it's being protected</Text>
              </View>
              <Text style={styles.text}>{sp.conservation_notes}</Text>
            </View>
          ) : null}

          <Button label={`See the ${sp.common_name} keepsake`} loading={opening} onPress={keepsake} style={{ marginTop: 8 }} />
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ icon, label, value, bg, ink }: { icon: IconName; label: string; value: string | null; bg: string; ink: string }) {
  return (
    <View style={[styles.fact, { backgroundColor: bg }]}>
      <Icon name={icon} size={22} color={ink} />
      <Text style={[styles.factLabel, { color: ink }]}>{label}</Text>
      <Text style={styles.factValue}>{value ?? 'Not recorded yet'}</Text>
    </View>
  );
}

function Card({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <View style={styles.edge}>
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name={icon} size={22} color={colors.ink} />
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  hero: { overflow: 'hidden' },
  body: { marginTop: -26, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.cream, paddingHorizontal: 18, paddingTop: 22, gap: 14 },
  kicker: { fontFamily: font.extrabold, fontSize: 14, color: colors.primaryDark },
  name: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: colors.ink, marginTop: -12 },
  sci: { fontFamily: font.semibold, fontSize: 16, fontStyle: 'italic', color: colors.inkSoft, marginTop: -12 },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, borderRadius: 22, padding: 14, gap: 4 },
  factLabel: { fontFamily: font.display, fontSize: 16, marginTop: 4 },
  factValue: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  text: { fontFamily: font.semibold, fontSize: 15.5, lineHeight: 23, color: colors.inkSoft },
  fun: { borderRadius: 24, backgroundColor: colors.goldTint, padding: 18, gap: 10 },
  threatName: { fontFamily: font.title, fontSize: 15.5, color: colors.ink },
  notes: { borderRadius: 24, padding: 18, gap: 10, borderBottomWidth: 4 },
});
