import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPartners } from '@/api';
import { BIOMES, biomeLabel, type BiomeId } from '@/biomes';
import { BADGES } from '@/components/art/assets';
import { BiomeScene } from '@/components/art/BiomeScene';
import { Button } from '@/components/Button';
import { SET_STYLE } from '@/components/card/cardStyle';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { RelicBadge } from '@/components/RelicBadge';
import { RoundButton } from '@/components/RoundButton';
import { colors, font, habitat, line } from '@/theme';
import type { Partner } from '@/types';
import { useImpactProgress } from '@/useImpactProgress';
import { earnedJourneyBadges } from '@/replay';

const MAX_LEVEL = 6;
const PAD = 18;
const GAP = 10;

/**
 * One habitat badge, opened from the Ranger tab: its level and what the next
 * level unlocks, its six relics, the species that live there (a Caretaker relic
 * each) and the groups protecting it. Ends with a way to collect more.
 */
export default function HabitatPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const biome = (BIOMES.find((b) => b.id === id)?.id ?? 'ocean') as BiomeId;
  const label = biomeLabel(biome);
  const t = habitat[biome];
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tileW = Math.floor((width - PAD * 2 - GAP * 2) / 3);
  const { adoptions, species, progress, replays } = useImpactProgress();
  const [partners, setPartners] = useState<Partner[]>([]);

  useEffect(() => {
    getPartners()
      .then(setPartners)
      .catch(() => {});
  }, []);

  const bp = progress.find((p) => p.biome === biome);
  const level = bp?.level ?? 1;
  const earned = level > 1;
  const biomeSpecies = useMemo(() => species.filter((s) => s.biome === biome), [species, biome]);
  const biomePartners = useMemo(() => {
    const ids = new Set(biomeSpecies.map((s) => s.id));
    return partners.filter((p) => (p.species_ids ?? []).some((sid) => ids.has(sid)));
  }, [partners, biomeSpecies]);
  // Journey badges of your animals from this habitat: keepsakes, separate from the relics (they don't count toward the level).
  const journeyBadges = useMemo(() => {
    const here = adoptions.filter((a) => a.animal?.species?.biome === biome);
    const animals = here.flatMap((a) => {
      const info = replays.get(a.animal_id);
      return info ? [{ animalId: a.animal_id, name: a.animal?.name ?? 'Your animal', points: info.journey.points, adoptedAt: info.adoptedAt }] : [];
    });
    return earnedJourneyBadges(animals, Date.now());
  }, [adoptions, replays, biome]);
  const openRelic = (ruleId: string) => router.push(`/relic?biome=${biome}&relic=${encodeURIComponent(ruleId)}`);

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* The habitat, its badge and level */}
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: t.deep }]}>
          <BiomeScene biome={biome} />
          <View style={[StyleSheet.absoluteFill, styles.shade]} />
          <View style={styles.topBar}>
            <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/ranger'))} />
          </View>
          <Image source={earned ? BADGES[biome].earned : BADGES[biome].locked} style={styles.badge} resizeMode="contain" />
          <Text style={styles.title}>{label}</Text>
          <View style={styles.levelPill}>
            <Text style={styles.levelPillText}>{earned ? `Level ${level} of ${MAX_LEVEL}` : 'Badge not earned yet'}</Text>
          </View>
        </View>

        <View style={styles.body}>
          {/* Progress to the next level, and the reward we can honestly promise */}
          <View style={[styles.edge, { backgroundColor: t.main }]}>
            <View style={[styles.card, { borderColor: t.main }]}>
              <View style={styles.levelHead}>
                <Text style={styles.cardTitle}>{level >= MAX_LEVEL ? 'Top level reached' : `Next: level ${level + 1}`}</Text>
                <Text style={styles.relicCount}>{bp?.relicsEarned ?? 0} of 6 relics</Text>
              </View>
              <ProgressBar value={level >= MAX_LEVEL ? 1 : (bp?.nextLevelProgress ?? 0)} color={t.main} track={t.tint} height={12} />
              <View style={styles.reward}>
                <Icon name={level >= 2 ? 'check' : 'lock'} size={18} color={level >= 2 ? t.ink : colors.inkSoft} />
                <Text style={styles.rewardText}>
                  {level >= 2 ? `${label} map skin unlocked. Choose it in the Atlas map settings.` : `Level 2 unlocks the ${label} map skin.`}
                </Text>
              </View>
            </View>
          </View>

          {/* The six relics */}
          <Text style={styles.h2}>Relics</Text>
          <View style={styles.grid}>
            {(bp?.relics ?? []).map((p) => (
              <RelicBadge key={p.rule.id} progress={p} width={tileW} onPress={() => openRelic(p.rule.id)} />
            ))}
          </View>

          {journeyBadges.length > 0 ? (
            <>
              <Text style={styles.h2}>Journey badges</Text>
              <View style={styles.journeyBadges}>
                {journeyBadges.map((b) => (
                  <Pressable key={b.key} onPress={() => router.push(`/journey/${b.animalId}`)} style={styles.journeyBadge} accessibilityRole="button">
                    <View style={[styles.journeyIcon, { backgroundColor: t.main }]}>
                      <Icon name="route" size={18} color={colors.onDark} />
                    </View>
                    <Text style={styles.journeyTitle} numberOfLines={1}>
                      {b.title}
                    </Text>
                    <Text style={styles.journeyName} numberOfLines={1}>
                      {b.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {/* Who lives here: a Caretaker relic per species */}
          {biomeSpecies.length > 0 ? (
            <>
              <Text style={styles.h2}>Animals of the {label.toLowerCase()}</Text>
              <View style={styles.grid}>
                {biomeSpecies.map((s) => {
                  const n = adoptions.filter((a) => (a.animal?.species?.id ?? a.animal?.species_id) === s.id).length;
                  return (
                    <Pressable
                      key={s.id}
                      style={({ pressed }) => [styles.species, { width: tileW }, pressed && { transform: [{ scale: 0.96 }] }]}
                      onPress={() => openRelic(`${biome}-caretaker-${s.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`${s.common_name}, ${n > 0 ? `${n} collected` : 'not met yet'}`}
                    >
                      <View
                        style={[styles.circle, { borderColor: n > 0 ? t.main : 'transparent', backgroundColor: t.tint }, n === 0 && styles.faded]}
                      >
                        {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                      </View>
                      <Text style={styles.speciesName} numberOfLines={2}>
                        {s.common_name}
                      </Text>
                      <Text style={styles.speciesSub}>{n > 0 ? `${n} collected` : 'Not met yet'}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Who protects it */}
          {biomePartners.length > 0 ? (
            <>
              <Text style={styles.h2}>Protecting the {label.toLowerCase()}</Text>
              <View style={{ gap: GAP }}>
                {biomePartners.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={p.url ? () => Linking.openURL(p.url!).catch(() => {}) : undefined}
                    disabled={!p.url}
                    accessibilityRole={p.url ? 'link' : undefined}
                    style={({ pressed }) => [styles.lineEdge, pressed && { opacity: 0.85 }]}
                  >
                    <View style={styles.partner}>
                      <View style={styles.logo}>
                        {p.logo_url ? (
                          <FadeImage source={{ uri: p.logo_url }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                        ) : (
                          <Icon name="leaf" size={22} color={t.main} />
                        )}
                      </View>
                      <Text style={styles.partnerName}>{p.name}</Text>
                      {p.url ? <Icon name="chevron" size={18} color={colors.faint} /> : null}
                    </View>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          <View style={{ marginTop: 28, gap: 10, alignItems: 'center' }}>
            {bp && bp.speciesTotal > 0 ? <Chip tone={biome} icon={SET_STYLE[biome].icon} label={`${bp.speciesCollected} of ${bp.speciesTotal} species met`} /> : null}
            <Button
              label={`Collect more ${label.toLowerCase()} animals`}
              onPress={() => router.push(`/set/${biome}`)}
              style={{ alignSelf: 'stretch' }}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  journeyBadges: { gap: 8 },
  journeyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  journeyIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  journeyTitle: { flex: 1, fontFamily: font.display, fontSize: 16, color: colors.ink },
  journeyName: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, maxWidth: 120 },
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { alignItems: 'center', paddingBottom: 24, overflow: 'hidden' },
  shade: { backgroundColor: 'rgba(10,31,51,0.22)' },
  topBar: { alignSelf: 'stretch', paddingHorizontal: PAD },
  badge: { width: 150, height: 150, marginTop: -6 },
  title: {
    fontFamily: font.display,
    fontSize: 38,
    color: colors.onDark,
    textShadowColor: 'rgba(10,31,51,0.5)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 2 },
  },
  levelPill: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 16, height: 34, justifyContent: 'center', marginTop: 6 },
  levelPillText: { fontFamily: font.display, fontSize: 16, color: colors.ink },

  body: { paddingHorizontal: PAD, paddingTop: 18 },
  edge: { borderRadius: 24, paddingBottom: 4 },
  card: { borderRadius: 24, borderWidth: 2, backgroundColor: colors.card, padding: 16, gap: 12 },
  levelHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  cardTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  relicCount: { fontFamily: font.bold, fontSize: 14, color: colors.inkSoft },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.tan, borderRadius: 16, padding: 12 },
  rewardText: { flex: 1, fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, color: colors.inkSoft },

  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  species: { alignItems: 'center' },
  circle: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, overflow: 'hidden' },
  faded: { opacity: 0.5 },
  speciesName: { fontFamily: font.title, fontSize: 14, lineHeight: 17, color: colors.ink, textAlign: 'center', marginTop: 6 },
  speciesSub: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 1 },

  lineEdge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  partner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: line,
    backgroundColor: colors.card,
    padding: 12,
  },
  logo: { width: 52, height: 52, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  partnerName: { flex: 1, fontFamily: font.display, fontSize: 17, color: colors.ink },
});
