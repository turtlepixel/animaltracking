import React, { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals, getPartners } from '@/api';
import { BiomeScene } from '@/components/art/BiomeScene';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { Skeleton } from '@/components/Skeleton';
import { PARTNER_PLEDGE } from '@/config';
import { IUCN_LABEL, normalizeIucn, type IucnCode } from '@/iucn';
import { colors, font, habitat, line } from '@/theme';
import type { Adoption, Partner, Species } from '@/types';

// Threatened categories get the warning colour; the rest the calm green.
const THREATENED: IucnCode[] = ['EX', 'EW', 'CR', 'EN', 'VU'];
const green = habitat.forest;

/** How a keepsake turns into support, in three honest steps. */
const STEPS: { icon: IconName; text: string }[] = [
  { icon: 'bag', text: 'You collect a keepsake' },
  { icon: 'leaf', text: 'A share goes to the team' },
  { icon: 'satellite', text: 'Their tracking reaches you' },
];

/**
 * Your impact: what your keepsakes support, kept apart from your own
 * achievements (those live on the Ranger tab). No money figures until real
 * donations are recorded: just who you're backing and what your animals face.
 */
export default function YourImpact() {
  const insets = useSafeAreaInsets();
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getMyAnimals(), getPartners().catch(() => [] as Partner[])])
        .then(([a, p]) => {
          if (!active) return;
          setAdoptions(a);
          setPartners(p);
        })
        .catch(() => {})
        .finally(() => active && setLoaded(true));
      return () => {
        active = false;
      };
    }, []),
  );

  // The species you follow, once each, and the partners working on them.
  const species = useMemo(() => {
    const byId = new Map<string, Species>();
    for (const ad of adoptions) if (ad.animal?.species) byId.set(ad.animal.species.id, ad.animal.species);
    return [...byId.values()].sort((a, b) => a.common_name.localeCompare(b.common_name));
  }, [adoptions]);
  const myPartners = useMemo(() => {
    const ids = new Set(species.map((s) => s.id));
    return partners.filter((p) => (p.species_ids ?? []).some((id) => ids.has(id)));
  }, [partners, species]);
  const threatened = species.filter((s) => THREATENED.includes(normalizeIucn(s.iucn_status))).length;
  const animals = new Set(adoptions.map((a) => a.animal?.id ?? a.animal_id)).size;
  const empty = loaded && species.length === 0;

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* Painted forest, the leaf medallion and your real counts */}
        <View style={[styles.hero, { paddingTop: insets.top + 10 }]}>
          <BiomeScene biome="forest" />
          <View style={[StyleSheet.absoluteFill, styles.shade]} />
          <View style={styles.topBar}>
            <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/ranger'))} />
          </View>
          <View style={styles.medalEdge}>
            <View style={styles.medal}>
              <Icon name="leaf" size={44} color={green.main} />
            </View>
          </View>
          <Text style={styles.title}>Your impact</Text>
          <Text style={styles.subtitle}>Who your keepsakes support</Text>
          {loaded && !empty ? (
            <View style={styles.stats}>
              <Stat value={animals} label={animals === 1 ? 'animal' : 'animals'} />
              <Stat value={species.length} label="species" />
              <Stat value={myPartners.length} label={myPartners.length === 1 ? 'partner' : 'partners'} />
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          {/* How it works */}
          <View style={styles.pledge}>
            <Text style={styles.pledgeTitle}>How your keepsakes help</Text>
            <Text style={styles.pledgeText}>{PARTNER_PLEDGE}</Text>
            <View style={styles.steps}>
              {STEPS.map((s, i) => (
                <React.Fragment key={s.text}>
                  {i > 0 ? <Icon name="chevron" size={16} color={green.main} /> : null}
                  <View style={styles.step}>
                    <View style={styles.stepIcon}>
                      <Icon name={s.icon} size={20} color={green.deep} />
                    </View>
                    <Text style={styles.stepText}>{s.text}</Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>

          {!loaded ? (
            <View style={{ gap: 12, marginTop: 28 }}>
              <Skeleton height={110} round={24} />
              <Skeleton height={96} round={24} />
              <Skeleton height={96} round={24} />
            </View>
          ) : empty ? (
            <View style={[styles.edge, { marginTop: 24 }]}>
              <View style={[styles.card, styles.emptyCard]}>
                <View style={styles.emptyIcon}>
                  <Icon name="leaf" size={34} color={green.main} />
                </View>
                <Text style={styles.emptyTitle}>Your impact starts with your first animal</Text>
                <Text style={styles.emptyText}>Collect a keepsake and the researchers and conservation groups it supports will show up here.</Text>
                <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 4 }}>
                  <Button label="Scan a code" onPress={() => router.push('/scan')} />
                  <Button label="Visit the shop" variant="secondary" onPress={() => router.push('/shop')} />
                </View>
              </View>
            </View>
          ) : (
            <>
              {myPartners.length > 0 ? (
                <>
                  <Text style={styles.h2}>Partners you support</Text>
                  <View style={{ gap: 12 }}>
                    {myPartners.map((p) => (
                      <PartnerCard key={p.id} partner={p} species={species.filter((s) => p.species_ids?.includes(s.id))} />
                    ))}
                  </View>
                </>
              ) : null}

              <View style={styles.h2Row}>
                <Text style={[styles.h2, { marginTop: 0, marginBottom: 0, flex: 1 }]}>Your animals' status</Text>
                {threatened > 0 ? <Chip size="sm" tone="danger" icon="shield" label={`${threatened} threatened`} /> : null}
              </View>
              <View style={{ gap: 12 }}>
                {species.map((s) => (
                  <StatusCard key={s.id} species={s} />
                ))}
              </View>

              {/* Grow it: the honest pitch for one more keepsake */}
              <View style={styles.moreEdge}>
                <View style={styles.more}>
                  <View style={styles.moreHead}>
                    <Icon name="bag" size={22} color={colors.primaryDark} />
                    <Text style={styles.moreTitle}>Back another animal</Text>
                  </View>
                  <Text style={styles.moreText}>Every keepsake you collect adds its animal, and the people tracking it, to this page.</Text>
                  <Button label="Visit the shop" onPress={() => router.push('/shop')} />
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** One partner: logo, what they do, which of your species they work on, and their website. */
function PartnerCard({ partner: p, species }: { partner: Partner; species: Species[] }) {
  const open = p.url ? () => Linking.openURL(p.url!).catch(() => {}) : undefined;
  return (
    <View style={styles.edge}>
      <View style={[styles.card, { gap: 12 }]}>
        <View style={styles.row}>
          <View style={styles.logo}>
            {p.logo_url ? (
              <FadeImage source={{ uri: p.logo_url }} style={StyleSheet.absoluteFill} resizeMode="contain" />
            ) : (
              <Icon name="leaf" size={26} color={green.main} />
            )}
          </View>
          <Text style={[styles.cardTitle, { flex: 1 }]}>{p.name}</Text>
        </View>
        {p.description ? (
          <Text style={styles.cardText} numberOfLines={4}>
            {p.description}
          </Text>
        ) : null}
        {species.length > 0 ? (
          <View style={styles.worksOn}>
            <View style={styles.faces}>
              {species.slice(0, 4).map((s, i) => (
                <View key={s.id} style={[styles.face, { marginLeft: i === 0 ? 0 : -10, backgroundColor: habitat[s.biome ?? 'other'].tint }]}>
                  {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                </View>
              ))}
            </View>
            <Text style={styles.worksOnText} numberOfLines={2}>
              Works on your {species.map((s) => s.common_name).join(', ')}
            </Text>
          </View>
        ) : null}
        {open ? <Button label="Visit their website" size="sm" variant="secondary" onPress={open} /> : null}
      </View>
    </View>
  );
}

/** One species you follow: its Red List status and the threat it faces most. Opens the species guide. */
function StatusCard({ species: s }: { species: Species }) {
  const code = normalizeIucn(s.iucn_status);
  const danger = THREATENED.includes(code);
  const threat = [...(s.threats ?? [])].sort((a, b) => b.severity - a.severity)[0];
  const t = habitat[s.biome ?? 'other'];
  return (
    <Pressable
      onPress={() => router.push(`/species/${s.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${s.common_name}${code !== 'NE' ? `, ${IUCN_LABEL[code]}` : ''}`}
    >
      {({ pressed }) => (
        <View style={[styles.edge, { paddingTop: pressed ? 2 : 0, paddingBottom: pressed ? 1 : 3 }]}>
          <View style={[styles.card, { gap: 12 }]}>
            <View style={styles.row}>
              <View style={[styles.photo, { borderColor: t.main, backgroundColor: t.tint }]}>
                {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {s.common_name}
                </Text>
                {code !== 'NE' ? (
                  <Chip size="sm" icon="shield" tone={danger ? 'danger' : 'forest'} label={IUCN_LABEL[code]} style={{ alignSelf: 'flex-start' }} />
                ) : null}
              </View>
              <Icon name="chevron" size={18} color={colors.faint} />
            </View>
            {threat ? (
              <View style={styles.threat}>
                <View style={styles.threatHead}>
                  <Text style={styles.threatLabel}>Biggest threat</Text>
                  <Text style={styles.threatName} numberOfLines={1}>
                    {threat.name}
                  </Text>
                </View>
                <ProgressBar value={threat.severity / 100} color={colors.terracotta} track={colors.primaryTint} height={8} />
              </View>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },

  hero: { alignItems: 'center', paddingBottom: 50, overflow: 'hidden', backgroundColor: green.deep },
  shade: { backgroundColor: 'rgba(10,31,51,0.28)' },
  topBar: { alignSelf: 'stretch', paddingHorizontal: 18 },
  medalEdge: { width: 96, height: 100, borderRadius: 48, backgroundColor: green.deep, marginTop: -4 },
  medal: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: green.tint,
  },
  title: {
    fontFamily: font.display,
    fontSize: 36,
    color: colors.onDark,
    marginTop: 12,
    textShadowColor: 'rgba(10,31,51,0.5)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 2 },
  },
  subtitle: { fontFamily: font.bold, fontSize: 16, color: colors.onDark, opacity: 0.92, marginTop: 2 },
  stats: { flexDirection: 'row', alignSelf: 'stretch', gap: 10, marginTop: 16, paddingHorizontal: 18 },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: green.main,
  },
  statValue: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  statLabel: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft, marginTop: -2 },

  body: { marginTop: -28, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.cream, paddingHorizontal: 18, paddingTop: 20 },

  pledge: { backgroundColor: green.tint, borderRadius: 24, padding: 18, borderBottomWidth: 4, borderBottomColor: green.main, gap: 6 },
  pledgeTitle: { fontFamily: font.display, fontSize: 20, color: green.ink },
  pledgeText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  stepIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: font.bold, fontSize: 12.5, lineHeight: 16, color: green.ink, textAlign: 'center' },

  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, marginTop: 28, marginBottom: 12 },
  h2Row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28, marginBottom: 12 },

  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { width: 56, height: 56, borderRadius: 16, overflow: 'hidden', backgroundColor: green.tint, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: font.display, fontSize: 19, lineHeight: 23, color: colors.ink },
  cardText: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 21, color: colors.inkSoft },
  worksOn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.tan, borderRadius: 16, padding: 10 },
  faces: { flexDirection: 'row' },
  face: { width: 32, height: 32, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: colors.card },
  worksOnText: { flex: 1, fontFamily: font.bold, fontSize: 13.5, lineHeight: 18, color: colors.inkSoft },

  photo: { width: 68, height: 68, borderRadius: 34, overflow: 'hidden', borderWidth: 3 },
  threat: { backgroundColor: colors.cream, borderRadius: 16, padding: 12, gap: 8 },
  threatHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  threatLabel: { fontFamily: font.bold, fontSize: 13, color: colors.muted },
  threatName: { flex: 1, fontFamily: font.title, fontSize: 15, color: colors.ink },

  moreEdge: { marginTop: 28, borderRadius: 24, backgroundColor: colors.primary, paddingBottom: 4 },
  more: { borderRadius: 24, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint, padding: 18, gap: 10 },
  moreHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moreTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  moreText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft },

  emptyCard: { alignItems: 'center', gap: 8, padding: 22 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: green.tint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: font.display, fontSize: 21, lineHeight: 26, color: colors.ink, textAlign: 'center' },
  emptyText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft, textAlign: 'center' },
});
