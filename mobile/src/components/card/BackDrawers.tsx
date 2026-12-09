import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { IUCN_LABEL, normalizeIucn } from '@/iucn';
import { colors, font, habitat, line } from '@/theme';
import type { Animal, DataSource, Partner } from '@/types';

/** A soft tinted fact that wraps, so long habitat or diet text is never cut off. */
function Fact({ icon, text, bg, fg }: { icon: IconName; text: string; bg: string; fg: string }) {
  return (
    <View style={[styles.fact, { backgroundColor: bg }]}>
      <Icon name={icon} size={18} color={fg} />
      <Text style={[styles.factText, { color: fg }]}>{text}</Text>
    </View>
  );
}

/** Drawer content: what the species is like, from the species record. */
export function SpeciesNotes({ animal }: { animal: Animal }) {
  const sp = animal.species;
  if (!sp) return <Text style={styles.body}>No species notes yet.</Text>;
  const iucn = normalizeIucn(sp.iucn_status);
  const about = sp.range_description?.trim() || sp.conservation_notes?.trim() || null;
  const [fact, ...more] = sp.fun_facts ?? [];
  return (
    <>
      <View style={styles.facts}>
        {sp.habitat ? <Fact icon="wave" text={sp.habitat} bg={habitat.ocean.tint} fg={habitat.ocean.ink} /> : null}
        {sp.diet ? <Fact icon="leaf" text={`Eats ${lowerFirst(sp.diet)}`} bg={habitat.forest.tint} fg={habitat.forest.ink} /> : null}
        {iucn !== 'NE' ? <Fact icon="shield" text={IUCN_LABEL[iucn]} bg={colors.primaryTint} fg={colors.terracotta} /> : null}
      </View>
      {sp.scientific_name ? <Text style={styles.latin}>{sp.scientific_name}</Text> : null}
      {about ? <Text style={styles.body}>{about}</Text> : null}
      {fact ? (
        <View style={styles.funCard}>
          <Icon name="bulb" size={30} color={colors.goldInk} />
          <View style={{ flex: 1 }}>
            <Text style={styles.funTitle}>Fun fact</Text>
            <Text style={styles.body}>{fact}</Text>
          </View>
        </View>
      ) : null}
      {more.slice(0, 2).map((f) => (
        <Text key={f} style={styles.bullet}>
          • {f}
        </Text>
      ))}
      <Button label={`Learn about the ${sp.common_name}`} variant="secondary" onPress={() => router.push(`/species/${sp.id}`)} />
    </>
  );
}

/** Drawer content: who collects the tracking data, and who your keepsake supports. */
export function TrackedBy({ animal, source, partner }: { animal: Animal; source: DataSource | null; partner: Partner | null }) {
  return (
    <>
      <View style={styles.block}>
        <Text style={styles.label}>TRACKING DATA</Text>
        <Text style={styles.big}>{source?.attribution_text ?? 'A wildlife research team'}</Text>
        <Text style={styles.body}>
          {animal.name} wears a small GPS tag. Each position it sends comes from a real research study, shared under the
          {source ? ` ${source.license.toUpperCase()}` : ''} licence.
        </Text>
        {source && source.delay_days > 0 ? (
          <Text style={styles.body}>
            To keep {animal.name} safe, positions appear {source.delay_days} days late, so nobody can use the map to find them.
          </Text>
        ) : null}
        {source?.study_url ? <Button label="View the study" variant="secondary" onPress={() => Linking.openURL(source.study_url!)} /> : null}
      </View>
      {partner ? (
        <View style={styles.block}>
          <Text style={styles.label}>YOUR KEEPSAKE SUPPORTS</Text>
          <View style={styles.partnerRow}>
            {partner.logo_url ? <FadeImage source={{ uri: partner.logo_url }} style={styles.logo} resizeMode="contain" /> : null}
            <Text style={[styles.big, { flex: 1 }]}>{partner.name}</Text>
          </View>
          {partner.description ? <Text style={styles.body}>{partner.description}</Text> : null}
          {partner.url ? <Button label="Visit their website" variant="secondary" onPress={() => Linking.openURL(partner.url!)} /> : null}
        </View>
      ) : null}
    </>
  );
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, maxWidth: '100%' },
  factText: { fontFamily: font.extrabold, fontSize: 14, flexShrink: 1 },
  latin: { fontFamily: font.semibold, fontStyle: 'italic', fontSize: 14, color: colors.muted, marginTop: -6 },
  body: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.inkSoft },
  bullet: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  funCard: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: colors.goldTint, borderRadius: 22, padding: 18 },
  funTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink, marginBottom: 2 },
  block: { gap: 10, backgroundColor: colors.card, borderRadius: 22, padding: 18, borderWidth: 1.5, borderColor: line },
  label: { fontFamily: font.black, fontSize: 12, letterSpacing: 1.2, color: colors.muted },
  big: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  partnerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 56, height: 56 },
});
