import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getTopics } from '@/api';
import { Button } from '@/components/Button';
import { AnimalCard } from '@/components/card/AnimalCard';
import { MINI_RATIO } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { SetRow } from '@/components/SetRow';
import { Skeleton } from '@/components/Skeleton';
import { TopicTile } from '@/components/learn/TopicTile';
import { bigIdeas, type Topic } from '@/learn';
import { useQuizPasses } from '@/useQuizPasses';
import { getLastVisits, type Visits } from '@/lastVisit';
import { usePrefs } from '@/prefs';
import { todayLines } from '@/todayStrip';
import { guessBadges } from '@/guess';
import { getGuessData, type GuessData } from '@/guessStore';
import { Stars } from '@/components/Stars';
import { useJourneyNotices } from '@/useJourneyNotices';
import { colors, font, layout, line } from '@/theme';
import { useCatalog } from '@/useCatalog';

const PAD = 18;
const GAP = 14;

/**
 * Home: the habitat sets first (how close you are to finishing each), then the
 * cards you've collected. Tapping a set opens its page with the locked slots.
 */
export default function Cards() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.floor((width - PAD * 2 - GAP) / 2);
  const { catalog, loaded, failed, replays, replaysLoaded } = useCatalog();
  const { units } = usePrefs();
  const [visits, setVisits] = useState<Visits | null>(null);
  const [game, setGame] = useState<GuessData | null>(null);
  const owned = catalog.sets.flatMap((s) => s.cards.filter((c) => c.owned));
  const [topics, setTopics] = useState<Topic[]>([]);
  const { passes } = useQuizPasses();
  const ideas = bigIdeas(topics);

  useEffect(() => {
    getTopics().then(setTopics);
  }, []);

  // News since your last look at each journey (the journey screen records visits).
  useFocusEffect(
    useCallback(() => {
      getLastVisits().then(setVisits);
      getGuessData().then(setGame);
    }, []),
  );
  const animalNames = useMemo(() => new Map(owned.map((e) => [e.animal.id, e.animal.name])), [owned]);
  useJourneyNotices(replays, animalNames, replaysLoaded && !failed, owned.length);
  const today = useMemo(() => {
    if (!visits) return [];
    const names = new Map(owned.map((e) => [e.animal.id, e.animal.name]));
    return todayLines([...replays.values()], visits, names, units, game?.predictions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replays, visits, units, catalog, game]);
  const stars = game ? game.results.reduce((n, r) => n + r.stars, 0) : 0;
  const badgesEarned = game ? guessBadges(game.results).filter((b) => b.at != null) : [];

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + layout.tabBarSpace + 24 }}>
      <View style={styles.head}>
        <Text style={styles.h1}>Your cards</Text>
        {loaded && catalog.total > 0 ? (
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {catalog.owned} / {catalog.total}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.sub}>Finish a habitat to complete its set.</Text>

      {!loaded ? (
        <View style={styles.sets}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width={width - PAD * 2} height={86} round={22} />
          ))}
        </View>
      ) : null}

      {loaded && failed && catalog.total === 0 ? (
        <Text style={styles.note}>Your cards couldn't load. Check your connection and come back to this tab.</Text>
      ) : null}

      {today.length > 0 ? (
        <View style={styles.today}>
          <Text style={styles.todayKicker}>Today</Text>
          {today.map((l) => (
            <Pressable key={l.animalId} onPress={() => router.push(l.href as never)} style={styles.todayRow} accessibilityRole="button">
              <Icon name="route" size={18} color={colors.primary} />
              <Text style={styles.todayText}>{l.text}</Text>
              <Icon name="chevron" size={16} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}

      {loaded ? (
        <View style={styles.sets}>
          {catalog.sets.map((set) => (
            <SetRow key={set.id} set={set} onPress={() => router.push(`/set/${set.id}`)} />
          ))}
        </View>
      ) : null}

      {ideas.length > 0 ? (
        <>
          <Text style={styles.h2}>Big ideas</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ideas}>
            {ideas.map((t) => (
              <TopicTile key={t.id} topic={t} passed={passes.topics.has(t.id)} width={150} onPress={() => router.push(`/topic/${t.id}`)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <Pressable onPress={() => router.push('/play')} style={styles.play} accessibilityRole="button" accessibilityLabel="Play Where next?">
        <View style={styles.playIcon}>
          <Icon name="compass" size={30} color={colors.onDark} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.playTitle}>Where next?</Text>
          <Text style={styles.playSub}>
            {stars > 0
              ? `${stars} star${stars === 1 ? '' : 's'}${badgesEarned.length ? ` · ${badgesEarned[badgesEarned.length - 1].title}` : ''}`
              : 'Guess where real animals travel'}
          </Text>
        </View>
        {stars > 0 ? <Stars n={Math.min(3, badgesEarned.length)} size={18} /> : <Icon name="chevron" size={18} color={colors.muted} />}
      </Pressable>

      {owned.length > 0 ? (
        <Pressable
          onPress={() => router.push('/battle')}
          style={[styles.play, { marginTop: 10 }]}
          accessibilityRole="button"
          accessibilityLabel="Play Head to head"
        >
          <View style={[styles.playIcon, { backgroundColor: colors.gold }]}>
            <Icon name="crown" size={30} color={colors.ink} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.playTitle}>Head to head</Text>
            <Text style={styles.playSub}>Your cards against wild ones, with real tag numbers</Text>
          </View>
          <Icon name="chevron" size={18} color={colors.muted} />
        </Pressable>
      ) : null}

      {loaded && !failed && catalog.total > 0 && owned.length === 0 ? (
        <View style={styles.start}>
          <View style={styles.startIcon}>
            <Icon name="scan" size={28} color={colors.primary} />
          </View>
          <Text style={styles.startTitle}>Find your first animal</Text>
          <Text style={styles.startSub}>Scan the code that came with your keepsake to collect its card.</Text>
          <Button label="Scan a code" onPress={() => router.push('/scan')} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : null}

      {owned.length > 0 ? (
        <>
          <Text style={styles.h2}>Collected</Text>
          <View style={styles.grid}>
            {owned.map((entry) => (
              <AnimalCard
                key={entry.animal.id}
                entry={entry}
                size="mini"
                detail="stats"
                width={cardW}
                expert={passes.species.has(entry.animal.species_id)}
                onPress={() => router.push(`/card/${entry.animal.id}`)}
              />
            ))}
          </View>
        </>
      ) : null}

      {!loaded ? (
        <View style={[styles.grid, { marginTop: 28 }]}>
          {[0, 1].map((i) => (
            <Skeleton key={i} width={cardW} height={cardW * MINI_RATIO} round={22} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD },
  h1: { fontFamily: font.display, fontSize: 38, color: colors.ink },
  countPill: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 34,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
  },
  countText: { fontFamily: font.display, fontSize: 17, color: colors.onDark },
  sub: { fontFamily: font.semibold, fontSize: 15.5, color: colors.inkSoft, paddingHorizontal: PAD, marginTop: 2 },
  sets: { paddingHorizontal: PAD, gap: 10, marginTop: 18 },
  note: { fontFamily: font.bold, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 40, paddingHorizontal: 40, lineHeight: 20 },
  start: {
    alignItems: 'center',
    gap: 8,
    marginHorizontal: PAD,
    marginTop: 22,
    padding: 22,
    borderRadius: 26,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
  },
  startIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  startTitle: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  startSub: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center', lineHeight: 21, marginBottom: 8 },
  h2: { fontFamily: font.display, fontSize: 30, color: colors.ink, paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD },
  ideas: { gap: 12, paddingHorizontal: PAD, paddingBottom: 4 },
  today: {
    marginHorizontal: PAD,
    marginTop: 16,
    padding: 14,
    gap: 8,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: PAD,
    marginTop: 18,
    padding: 14,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  playIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  playTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  playSub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft },
  todayKicker: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 30 },
  todayText: { flex: 1, fontFamily: font.bold, fontSize: 15, color: colors.inkSoft, lineHeight: 20 },
});
