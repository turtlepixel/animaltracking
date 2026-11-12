import React, { useMemo } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { unfollowAnimal } from '@/api';
import { Button } from '@/components/Button';
import { IucnScale } from '@/components/IucnScale';
import { SUPPORT_EMAIL } from '@/config';
import { normalizeIucn } from '@/iucn';
import { usePrefs } from '@/prefs';
import { storyFallback } from '@/story';
import { computeTrackStats } from '@/trackStats';
import { formatDistance, formatSpeed } from '@/units';
import { Icon } from '@/components/Icon';
import { FadeImage } from '@/components/FadeImage';
import { Dialog } from '@/dialog';
import { colors, font, radius } from '@/theme';
import type { Animal, Journey, Partner, Species } from '@/types';

interface Props {
  animal: Animal;
  species: Species | null;
  journey: Journey | null;
  partner: Partner | null;
  adoptionId: string | null;
}

/** The tracking sheet's About tab, in the competitor's section order. */
export function AboutTab({ animal, species, journey, partner, adoptionId }: Props) {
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
              router.replace('/home');
            } catch (e) {
              Dialog.alert('Could not unfollow', e instanceof Error ? e.message : 'Unknown error');
            }
          },
        },
      ],
    );
  }

  return (
    <View>
      {/* 1. Hero */}
      <View style={styles.hero}>
        {animal.hero_image ? <FadeImage source={{ uri: animal.hero_image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
        <Svg style={styles.wave} width="100%" height={28} viewBox="0 0 400 28" preserveAspectRatio="none">
          <Path d="M0 14 C 60 0, 120 0, 200 12 S 330 28, 400 10 L 400 28 L 0 28 Z" fill={colors.card} />
        </Svg>
      </View>
      <Text style={styles.name}>{name}</Text>

      {/* 2. Stats */}
      <View style={styles.stats}>
        <StatRow icon="route" value={dist(stats?.kmSinceLast)} label="since last location" />
        <StatRow icon="route" value={dist(stats?.totalKm)} label="total distance" />
        <StatRow icon="gauge" value={spd(stats?.kmhSinceLast)} label="avg speed since last location" />
        <StatRow icon="gauge" value={spd(stats?.kmhSinceRelease)} label="avg speed since release" last />
      </View>

      {/* 3. About band */}
      <View style={styles.band}>
        <Text style={styles.bandTitle}>About {name}</Text>
        {threat ? (
          <View style={styles.threatCard}>
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Path d="M15 3l13 23H2z" fill="none" stroke={colors.terracotta} strokeWidth={2.4} strokeLinejoin="round" />
              <Path d="M15 11v7" stroke={colors.terracotta} strokeWidth={2.4} strokeLinecap="round" />
              <Circle cx={15} cy={22} r={1.5} fill={colors.terracotta} />
            </Svg>
            <View style={{ flex: 1 }}>
              <Text style={styles.threatLabel}>Biggest threat</Text>
              <Text style={styles.threatName}>{threat.name}</Text>
            </View>
          </View>
        ) : null}
        {species ? (
          <Pressable style={styles.guideRow} onPress={() => router.push(`/species/${species.id}`)}>
            <Text style={styles.guideText}>{species.common_name} species guide</Text>
            <Icon name="chevron" size={18} color={colors.onDarkSoft} />
          </Pressable>
        ) : null}
      </View>

      {/* 4. Story */}
      <View style={styles.section}>
        <Text style={styles.h2}>{name}'s story</Text>
        <Text style={styles.body}>{animal.story?.trim() || storyFallback(animal)}</Text>
        <Button label="Track another animal" onPress={() => router.push('/scan')} style={{ marginTop: 16 }} />
      </View>

      {/* 5. Conservation status */}
      <View style={[styles.section, styles.divided]}>
        <Text style={styles.h3}>Conservation status</Text>
        <IucnScale code={normalizeIucn(species?.iucn_status)} />
      </View>

      {/* 6. How you're helping */}
      {partner ? (
        <View style={[styles.section, styles.divided, { alignItems: 'center' }]}>
          <Text style={styles.h2}>How you're helping</Text>
          <Text style={styles.muted}>Part of every keepsake supports:</Text>
          {partner.logo_url ? <FadeImage source={{ uri: partner.logo_url }} style={styles.logo} resizeMode="contain" /> : null}
          <Text style={styles.partnerName}>{partner.name}</Text>
          {partner.description ? <Text style={[styles.body, { textAlign: 'center' }]}>{partner.description}</Text> : null}
          {partner.url ? (
            <Button label="Visit partner's website" variant="outlineDark" onPress={() => Linking.openURL(partner.url!)} style={{ marginTop: 14, alignSelf: 'stretch' }} />
          ) : null}
        </View>
      ) : null}

      {/* 7. Data credit (CC-BY requires attribution) */}
      {source ? (
        <Text style={styles.credit}>
          Tracking data: {source.attribution_text ?? source.study_url ?? 'research partner'} · licence {source.license.toUpperCase()}
        </Text>
      ) : null}

      {/* 8. Things to know */}
      <View style={[styles.section, styles.divided]}>
        <Text style={styles.h3}>Things to know</Text>
        <Text style={styles.body}>
          Tags send a position only when they can reach a satellite or a phone network — usually when the animal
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

      {/* 9–10. Report / unfollow */}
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

function StatRow({ icon, value, label, last }: { icon: 'route' | 'gauge'; value: string; label: string; last?: boolean }) {
  return (
    <View style={[styles.statRow, !last && styles.statDivider]}>
      <Svg width={26} height={22} viewBox="0 0 26 22">
        {icon === 'route' ? (
          <>
            <Circle cx={4} cy={17} r={2.5} fill={colors.ink} />
            <Path d="M7 15.5c4-1 5-6 9-7" fill="none" stroke={colors.ink} strokeWidth={2} strokeDasharray="2 2.5" />
            <Circle cx={20} cy={7} r={4} fill="none" stroke={colors.ink} strokeWidth={2} />
          </>
        ) : (
          <>
            <Path d="M3 17a10 10 0 0120 0" fill="none" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />
            <Path d="M13 17l5-6" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />
          </>
        )}
      </Svg>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 170, backgroundColor: colors.night3, marginTop: 14, overflow: 'hidden' },
  wave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
  name: { fontFamily: font.display, fontSize: 30, color: colors.ink, paddingHorizontal: 22, marginTop: 6 },
  stats: { paddingHorizontal: 22, marginTop: 10 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  statDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(34,48,30,0.08)' },
  statValue: { fontFamily: font.black, fontSize: 19, color: colors.ink, minWidth: 92 },
  statLabel: { flex: 1, textAlign: 'right', fontFamily: font.semibold, fontSize: 12, color: colors.muted },
  band: { backgroundColor: colors.primary, marginTop: 18, paddingHorizontal: 22, paddingVertical: 24, gap: 12 },
  bandTitle: { fontFamily: font.display, fontSize: 24, color: colors.onDark, textAlign: 'center' },
  threatCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: radius.md, padding: 16 },
  threatLabel: { fontFamily: font.extrabold, fontSize: 11, letterSpacing: 1, color: colors.muted, textTransform: 'uppercase' },
  threatName: { fontFamily: font.black, fontSize: 16, color: colors.ink, marginTop: 2 },
  guideRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  guideText: { fontFamily: font.extrabold, fontSize: 14, color: colors.onDark },
  guideChev: { fontFamily: font.bold, fontSize: 22, color: colors.onDarkSoft },
  section: { paddingHorizontal: 22, paddingVertical: 22 },
  divided: { borderTopWidth: 1, borderTopColor: 'rgba(34,48,30,0.08)' },
  h2: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginBottom: 8 },
  h3: { fontFamily: font.black, fontSize: 16, color: colors.ink, marginBottom: 12, textAlign: 'center' },
  body: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 22, color: colors.inkSoft },
  muted: { fontFamily: font.bold, fontSize: 13, color: colors.muted, marginBottom: 12 },
  logo: { width: 120, height: 80, marginBottom: 8 },
  partnerName: { fontFamily: font.black, fontSize: 17, color: colors.primary, marginBottom: 8 },
  credit: { fontFamily: font.semibold, fontSize: 10.5, lineHeight: 15, color: colors.faint, paddingHorizontal: 22, paddingBottom: 6 },
  footer: { paddingHorizontal: 22, paddingTop: 8, gap: 16, alignItems: 'center' },
  footerLink: { fontFamily: font.extrabold, fontSize: 14, color: colors.inkSoft },
});
