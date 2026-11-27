import React, { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { unfollowAnimal } from '@/api';
import { Button } from '@/components/Button';
import { IucnScale } from '@/components/IucnScale';
import { SUPPORT_EMAIL } from '@/config';
import { normalizeIucn } from '@/iucn';
import { usePrefs } from '@/prefs';
import { storyFallback } from '@/story';
import { computeTrackStats } from '@/trackStats';
import { formatDistance, formatSpeed } from '@/units';
import { Icon, type IconName } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { Dialog } from '@/dialog';
import { colors, font, line } from '@/theme';
import type { Animal, Journey, Partner, Species } from '@/types';

interface Props {
  animal: Animal;
  species: Species | null;
  journey: Journey | null;
  partner: Partner | null;
  adoptionId: string | null;
  onShare(): void;
}

/** The tracking sheet's About tab: the numbers, the story, the species and who it helps. */
export function AboutTab({ animal, species, journey, partner, adoptionId, onShare }: Props) {
  const { units } = usePrefs();
  const stats = useMemo(() => computeTrackStats(journey?.points ?? []), [journey]);
  const threat = useMemo(
    () => [...(species?.threats ?? [])].sort((a, b) => b.severity - a.severity)[0] ?? null,
    [species],
  );
  const source = animal.data_source;
  const name = animal.name;

  const dist = (km: number | null | undefined) => (km == null ? '—' : formatDistance(km, units));
  const spd = (kmh: number | null | undefined) => (kmh == null ? '—' : formatSpeed(kmh, units));

  function confirmUnfollow() {
    if (!adoptionId) return;
    Dialog.alert(
      `Stop following ${name}?`,
      `This can't be undone: ${name} leaves your collection for good, and the code you scanned can't be used again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unfollow',
          style: 'destructive',
          onPress: async () => {
            try {
              await unfollowAnimal(adoptionId);
              router.replace('/cards');
            } catch (e) {
              Dialog.alert('Could not unfollow', e instanceof Error ? e.message : 'Unknown error');
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.wrap}>
      {animal.hero_image ? (
        <View style={styles.hero}>
          <FadeImage source={{ uri: animal.hero_image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        </View>
      ) : null}

      <View style={styles.stats}>
        <Stat icon="route" value={dist(stats?.totalKm)} label="Total distance" />
        <Stat icon="pin" value={dist(stats?.kmSinceLast)} label="Since last location" />
        <Stat icon="compass" value={spd(stats?.kmhSinceRelease)} label="Avg speed overall" />
        <Stat icon="signal" value={spd(stats?.kmhSinceLast)} label="Avg speed lately" />
      </View>

      <View style={styles.section}>
        <Text style={styles.h2}>{name}'s story</Text>
        <Text style={styles.body}>{animal.story?.trim() || storyFallback(animal)}</Text>
      </View>

      {threat ? (
        <View style={styles.threat}>
          <View style={styles.threatIcon}>
            <Icon name="shield" size={22} color={colors.terracotta} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>BIGGEST THREAT</Text>
            <Text style={styles.threatName}>{threat.name}</Text>
          </View>
        </View>
      ) : null}

      {species ? (
        <Pressable onPress={() => router.push(`/species/${species.id}`)} accessibilityRole="button">
          {({ pressed }) => (
            <View style={[styles.listEdge, { paddingTop: pressed ? 2 : 0 }]}>
              <View style={[styles.listRow, { marginBottom: pressed ? 1 : 3 }]}>
                <Icon name="book" size={22} color={colors.ink} />
                <Text style={styles.listText}>{species.common_name} guide</Text>
                <Icon name="chevron" size={20} color={colors.ink} />
              </View>
            </View>
          )}
        </Pressable>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.h3}>Conservation status</Text>
        <IucnScale code={normalizeIucn(species?.iucn_status)} />
      </View>

      {partner ? (
        <View style={styles.block}>
          <Text style={styles.label}>YOUR KEEPSAKE SUPPORTS</Text>
          <View style={styles.partnerRow}>
            {partner.logo_url ? <FadeImage source={{ uri: partner.logo_url }} style={styles.logo} resizeMode="contain" /> : null}
            <Text style={[styles.h3, { flex: 1, marginBottom: 0 }]}>{partner.name}</Text>
          </View>
          {partner.description ? <Text style={styles.body}>{partner.description}</Text> : null}
          {partner.url ? <Button label="Visit their website" variant="secondary" onPress={() => Linking.openURL(partner.url!)} /> : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.h3}>Things to know</Text>
        <Text style={styles.body}>
          Tags send a position only when they can reach a satellite or a phone network, usually when the animal
          surfaces, lands or rests in the open. Gaps in the line mean the tag was quiet for a while, not that
          something went wrong.
        </Text>
        {source && source.delay_days > 0 ? (
          <Text style={[styles.body, { marginTop: 10 }]}>
            To protect {name}, locations are shown with a {source.delay_days}-day delay, so nobody can use this map
            to find the animal.
          </Text>
        ) : null}
      </View>

      {/* Data credit (CC-BY requires attribution) */}
      {source ? (
        <Text style={styles.credit}>
          Tracking data: {source.attribution_text ?? source.study_url ?? 'research partner'} · licence {source.license.toUpperCase()}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Button label={`Share ${name}`} variant="secondary" onPress={onShare} />
        <Button label="Track another animal" onPress={() => router.push('/scan')} />
      </View>

      <View style={styles.footer}>
        <Pressable onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Problem with ${name}`)}`)}>
          <Text style={styles.footerLink}>Report a problem</Text>
        </Pressable>
        {adoptionId ? (
          <Pressable onPress={confirmUnfollow}>
            <Text style={[styles.footerLink, { color: colors.terracotta }]}>Unfollow animal</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <View style={styles.statEdge}>
      <View style={styles.stat}>
        <Icon name={icon} size={20} color={colors.primary} />
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 12, gap: 16 },
  hero: { height: 180, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.night3 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statEdge: { width: '48%', flexGrow: 1, borderRadius: 20, backgroundColor: line },
  stat: { gap: 2, padding: 14, borderRadius: 20, marginBottom: 3, backgroundColor: colors.card, borderWidth: 1.5, borderColor: line },
  statValue: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginTop: 4 },
  statLabel: { fontFamily: font.semibold, fontSize: 12.5, color: colors.muted },
  section: { gap: 8 },
  h2: { fontFamily: font.display, fontSize: 26, color: colors.ink },
  h3: { fontFamily: font.display, fontSize: 20, color: colors.ink, marginBottom: 4 },
  body: { fontFamily: font.semibold, fontSize: 15.5, lineHeight: 23, color: colors.inkSoft },
  label: { fontFamily: font.black, fontSize: 12, letterSpacing: 1.2, color: colors.muted },
  threat: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primaryTint, borderRadius: 20, padding: 14 },
  threatIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  threatName: { fontFamily: font.display, fontSize: 18, color: colors.ink, marginTop: 2 },
  listEdge: { borderRadius: 20, backgroundColor: line },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
  },
  listText: { flex: 1, fontFamily: font.display, fontSize: 17, color: colors.ink },
  block: { gap: 10, backgroundColor: colors.card, borderRadius: 22, padding: 18, borderWidth: 1.5, borderColor: line },
  partnerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 56, height: 56 },
  credit: { fontFamily: font.semibold, fontSize: 11, lineHeight: 16, color: colors.faint },
  actions: { gap: 10 },
  footer: { paddingTop: 4, gap: 16, alignItems: 'center' },
  footerLink: { fontFamily: font.extrabold, fontSize: 14, color: colors.inkSoft },
});
