import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { devResetMe, getMilestonesFor, getMyProfile, getMyReferrals, type MyProfile } from '@/api';
import { useAuth } from '@/auth';
import { Button } from '@/components/Button';
import { BADGES } from '@/components/art/assets';
import { biomeLabel } from '@/biomes';
import { nextToCollect } from '@/cardCatalog';
import { Icon, type IconName } from '@/components/Icon';
import { JourneyTimeline } from '@/components/JourneyTimeline';
import { KitTile } from '@/components/KitTile';
import { NextCardCard } from '@/components/NextCardCard';
import { ProgressBar } from '@/components/ProgressBar';
import { ReferralCard } from '@/components/ReferralCard';
import { RoundButton } from '@/components/RoundButton';
import { Dialog } from '@/dialog';
import { usePrefs } from '@/prefs';
import { joinedLabel } from '@/profile';
import { guessBadges } from '@/guess';
import { getGuessData, type GuessData } from '@/guessStore';
import { buildMoments, replayMoments, type FollowedMilestone } from '@/rangerJourney';
import { rangerRank } from '@/rank';
import { colors, edge, font, layout, line } from '@/theme';
import type { BiomeProgress } from '@/impact';
import type { ReferralStatus } from '@/types';
import { formatDistance } from '@/units';
import { useCatalog } from '@/useCatalog';
import { useImpactProgress } from '@/useImpactProgress';

/**
 * Ranger: who you are as a ranger. Your rank and how far to the next one, the
 * numbers behind it, a badge per habitat, the story of your time so far and
 * the things you reach for most. Account and preferences live in Settings.
 */
export default function Ranger() {
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const { session } = useAuth();
  const isGuest = !!session && !!session.user.is_anonymous;
  const { adoptions, progress, replays } = useImpactProgress();
  const { catalog } = useCatalog();
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [referrals, setReferrals] = useState<ReferralStatus | null>(null);
  const [resetting, setResetting] = useState(false);
  const [milestones, setMilestones] = useState<FollowedMilestone[]>([]);
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [game, setGame] = useState<GuessData | null>(null);

  // Milestones of the animals you follow, once those are known. A failure
  // just leaves them out of the timeline.
  const animalKey = adoptions.map((a) => a.animal_id).join(',');
  useEffect(() => {
    let active = true;
    getMilestonesFor(animalKey ? animalKey.split(',') : [])
      .then((m) => active && setMilestones(m))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [animalKey]);
  const moments = useMemo(
    () => buildMoments({ adoptions, milestones: replayMoments(milestones, replays), progress, games: game ? guessBadges(game.results) : [] }),
    [adoptions, milestones, replays, progress, game],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyProfile()
        .then((p) => active && setProfile(p))
        .catch(() => {});
      getGuessData()
        .then((g) => active && setGame(g))
        .catch(() => {});
      // Hidden until migration 0012 is applied (the RPC fails before then).
      getMyReferrals()
        .then((r) => active && setReferrals(r))
        .catch(() => active && setReferrals(null));
      return () => {
        active = false;
      };
    }, []),
  );

  async function onReset() {
    setResetting(true);
    try {
      const r = await devResetMe();
      Dialog.alert('Collection reset', `Removed ${r.animals_removed} animal(s) and freed ${r.codes_reset} code(s). You can re-scan them now.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      Dialog.alert(
        'Reset needs one-time setup',
        `${msg}\n\nRun once in a terminal:\nnpx supabase db query --linked -f supabase/patch_dev_testing.sql`,
      );
    } finally {
      setResetting(false);
    }
  }

  function explain() {
    Dialog.alert(
      'How ranks and badges work',
      'Each habitat has six relics: follow 1, 3 and 5 of its animals, and watch them travel ' +
        `${[1_000, 10_000, 50_000].map((km) => formatDistance(km, units)).join(', ')}. ` +
        'Your first relic in a habitat earns its badge, and every relic raises it a level.\n\n' +
        'All your relics together set your rank, from Junior Ranger to Chief Ranger.',
    );
  }

  const relics = progress.reduce((n, p) => n + p.relicsEarned, 0);
  const rank = rangerRank(relics);
  const species = progress.reduce((n, p) => n + p.speciesCollected, 0);
  const speciesTotal = progress.reduce((n, p) => n + p.speciesTotal, 0);
  const km = progress.reduce((n, p) => n + p.km, 0);
  const name = profile?.display_name?.trim() || 'Explorer';
  const next = nextToCollect(catalog);

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + layout.tabBarSpace + 20 }}>
      <View style={styles.top}>
        <Text style={styles.h1}>Ranger</Text>
        <RoundButton icon="settings" accessibilityLabel="Settings" onPress={() => router.push('/settings')} />
      </View>

      {/* Your rank */}
      <View style={styles.rankEdge}>
        <View style={styles.rank}>
          <View style={styles.medalRing}>
            <View style={styles.medal}>
              <Icon name={rank.rank.icon} size={44} color={colors.onDark} />
            </View>
          </View>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {name}
          </Text>
          <Text style={styles.rankTitle}>{rank.rank.title}</Text>
          {profile?.created_at ? <Text style={styles.joined}>{joinedLabel(profile.created_at)}</Text> : null}
          <View style={styles.rankBar}>
            <ProgressBar value={rank.progress} color={colors.gold} track={colors.goldTint} height={12} />
            <Text style={styles.rankNext}>
              {rank.next
                ? `${rank.toNext} more ${rank.toNext === 1 ? 'relic' : 'relics'} to ${rank.next.title}`
                : `Top rank: ${relics} relics earned`}
            </Text>
          </View>

          {/* Habitat badges: earned in colour with their level; tap for the habitat. */}
          <View style={styles.badgeRow}>
            {progress.map((p) => (
              <Badge key={p.biome} progress={p} />
            ))}
          </View>
          <Pressable onPress={explain} hitSlop={8} accessibilityRole="button" accessibilityLabel="How ranks and badges work" style={styles.how}>
            <Icon name="help" size={16} color={colors.inkSoft} />
            <Text style={styles.howText}>How it works</Text>
          </Pressable>
        </View>
      </View>

      {/* The numbers behind it */}
      <View style={styles.stats}>
        <Stat icon="cards" value={`${catalog.owned}`} sub={`of ${catalog.total} cards`} />
        <Stat icon="leaf" value={`${species}`} sub={`of ${speciesTotal} species`} />
        <Stat icon="route" value={formatDistance(km, units)} sub="followed" />
      </View>

      {isGuest ? (
        <Pressable
          style={({ pressed }) => [styles.save, pressed && { opacity: 0.9 }]}
          onPress={() => router.push('/sign-in?mode=link')}
          accessibilityRole="button"
        >
          <View style={styles.saveIcon}>
            <Icon name="shield" size={22} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.saveTitle}>Save your collection</Text>
            <Text style={styles.saveSub}>Add your email to keep your animals if you change phones.</Text>
          </View>
          <Icon name="chevron" size={18} color={colors.muted} />
        </Pressable>
      ) : null}

      {next ? (
        <View style={[styles.pad, { marginTop: 14 }]}>
          <NextCardCard set={next.set} species={next.species} />
        </View>
      ) : null}

      {/* The things you reach for most */}
      <Text style={[styles.h2, styles.sectionTitle]}>Your kit</Text>
      <View style={styles.kit}>
        <KitTile icon="pin" label="Find a store" detail="Keepsakes near you" tone="ocean" onPress={() => router.push('/stores')} />
        <KitTile icon="bag" label="My orders" detail="Track a keepsake" tone="savanna" onPress={() => router.push('/orders')} />
        <KitTile icon="gift" label="Invite friends" detail="Share your invite" tone="skies" onPress={() => router.push('/invite')} />
        <KitTile icon="leaf" label="Your impact" detail="Who you're helping" tone="forest" onPress={() => router.push('/impact')} />
      </View>

      {/* Your story so far: the newest moment, the rest behind the arrow */}
      <Pressable
        style={styles.journeyHead}
        onPress={() => moments.length > 1 && setJourneyOpen((v) => !v)}
        disabled={moments.length <= 1}
        accessibilityRole="button"
        accessibilityState={{ expanded: journeyOpen }}
        accessibilityLabel={`Your journey, ${moments.length} moments`}
      >
        <Text style={styles.h2}>Your journey</Text>
        {moments.length > 0 ? <Text style={styles.count}>{moments.length}</Text> : null}
        <View style={{ flex: 1 }} />
        {moments.length > 1 ? (
          <View style={[styles.chevron, { transform: [{ rotate: journeyOpen ? '-90deg' : '90deg' }] }]}>
            <Icon name="chevron" size={20} color={colors.ink} />
          </View>
        ) : null}
      </Pressable>
      <View style={styles.pad}>
        {moments.length === 0 ? (
          <View style={styles.emptyEdge}>
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Your story starts when you scan your first keepsake.</Text>
              <Button label="Scan a code" onPress={() => router.push('/scan')} />
            </View>
          </View>
        ) : (
          <JourneyTimeline moments={journeyOpen ? moments : moments.slice(0, 1)} />
        )}
      </View>

      {referrals ? (
        <View style={[styles.pad, { marginTop: 26 }]}>
          <ReferralCard status={referrals} />
        </View>
      ) : null}

      {__DEV__ ? (
        <View style={styles.devBox}>
          <Text style={styles.devLabel}>TESTING (dev builds only)</Text>
          <Button label="Reveal an animal (auto-scan a code)" variant="secondary" onPress={() => router.push('/reveal?dev=1')} />
          <Button label={resetting ? 'Resetting…' : 'Reset my collection'} variant="secondary" disabled={resetting} onPress={onReset} />
          <Text style={styles.devHint}>Reveal auto-scans the real test codes (no typing). Reset recycles used codes so you can go again.</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

/** One habitat badge in the rank card. */
function Badge({ progress }: { progress: BiomeProgress }) {
  const earned = progress.level > 1;
  const label = biomeLabel(progress.biome);
  return (
    <Pressable
      style={({ pressed }) => [styles.badge, pressed && { transform: [{ scale: 0.94 }] }]}
      onPress={() => router.push(`/biome/${progress.biome}`)}
      accessibilityRole="button"
      accessibilityLabel={earned ? `${label} badge, level ${progress.level}` : `${label} badge, not earned yet`}
    >
      <Image source={earned ? BADGES[progress.biome].earned : BADGES[progress.biome].locked} style={styles.badgeImg} resizeMode="contain" />
      <Text style={[styles.badgeLevel, !earned && { color: colors.muted }]}>{earned ? `Lv ${progress.level}` : label}</Text>
    </Pressable>
  );
}

function Stat({ icon, value, sub }: { icon: IconName; value: string; sub: string }) {
  return (
    <View style={styles.statEdge}>
      <View style={styles.stat}>
        <Icon name={icon} size={20} color={colors.inkSoft} />
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {value}
        </Text>
        <Text style={styles.statSub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
    </View>
  );
}

const PAD = 18;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD },
  h1: { fontFamily: font.display, fontSize: 38, color: colors.ink },
  pad: { paddingHorizontal: PAD, marginTop: 12 },

  rankEdge: { marginHorizontal: PAD, marginTop: 14, borderRadius: 28, backgroundColor: colors.goldDeep, paddingBottom: edge.width },
  rank: {
    alignItems: 'center',
    borderRadius: 28,
    borderWidth: 3,
    borderColor: colors.gold,
    backgroundColor: colors.card,
    paddingTop: 22,
    paddingBottom: 8,
    paddingHorizontal: 20,
  },
  medalRing: { width: 104, height: 104, borderRadius: 52, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  medal: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.gold,
    borderBottomWidth: 4,
    borderBottomColor: colors.goldDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: font.display, fontSize: 30, color: colors.ink, marginTop: 10 },
  rankTitle: { fontFamily: font.display, fontSize: 19, color: colors.goldInk },
  joined: { fontFamily: font.semibold, fontSize: 13, color: colors.muted, marginTop: 2 },
  rankBar: { alignSelf: 'stretch', marginTop: 14, gap: 6 },
  rankNext: { fontFamily: font.bold, fontSize: 14, color: colors.inkSoft, textAlign: 'center' },

  stats: { flexDirection: 'row', gap: 10, paddingHorizontal: PAD, marginTop: 14 },
  statEdge: { flex: 1, borderRadius: 20, backgroundColor: line, paddingBottom: 3 },
  stat: { borderRadius: 20, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 12, gap: 2 },
  statValue: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginTop: 4 },
  statSub: { fontFamily: font.semibold, fontSize: 12.5, color: colors.muted },

  save: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: PAD,
    marginTop: 14,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
    padding: 14,
  },
  saveIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  saveTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  saveSub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, marginTop: 2, lineHeight: 19 },

  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  how: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, minHeight: 44, paddingHorizontal: 12 },
  howText: { fontFamily: font.extrabold, fontSize: 14, color: colors.inkSoft },
  badgeRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1.5,
    borderTopColor: line,
  },
  badge: { flex: 1, alignItems: 'center' },
  badgeImg: { width: 62, height: 62 },
  badgeLevel: { fontFamily: font.display, fontSize: 14, color: colors.ink, marginTop: 2 },
  journeyHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PAD, minHeight: 44, marginTop: 22, marginBottom: 6 },
  count: {
    fontFamily: font.display,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.tan,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  chevron: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.tan, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  kit: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: PAD },
  emptyEdge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  empty: { borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 14 },
  emptyTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink, textAlign: 'center' },

  devBox: {
    marginHorizontal: PAD,
    marginTop: 28,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.faint,
    padding: 16,
    gap: 10,
  },
  devLabel: { fontFamily: font.black, fontSize: 11.5, letterSpacing: 1.2, color: colors.muted },
  devHint: { fontFamily: font.semibold, fontSize: 12, color: colors.muted, lineHeight: 17 },
});
