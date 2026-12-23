import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getTopics } from '@/api';
import { Button } from '@/components/Button';
import { AnimalCard } from '@/components/card/AnimalCard';
import { MINI_RATIO } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { SetRow } from '@/components/SetRow';
import { Skeleton } from '@/components/Skeleton';
import { LearnPlay } from '@/components/LearnPlay';
import { Segmented } from '@/components/Segmented';
import { bigIdeas, quizzesToTry, type Topic } from '@/learn';
import { useQuizPasses } from '@/useQuizPasses';
import { getLastVisits, type Visits } from '@/lastVisit';
import { usePrefs } from '@/prefs';
import { todayLines } from '@/todayStrip';
import { guessBadges } from '@/guess';
import { getGuessData, type GuessData } from '@/guessStore';
import { useJourneyNotices } from '@/useJourneyNotices';
import { colors, font, layout, line } from '@/theme';
import { useCatalog } from '@/useCatalog';

const PAD = 18;
const GAP = 14;

/**
 * Home, with two sides. "My cards" is the binder: today's journey news in one
 * line, the cards you've collected (newest first) and the habitat sets. "Learn & play" holds
 * the games, the big-idea topics and the quizzes you can take next.
 * `/cards?view=play` opens the second side.
 */
export default function Cards() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Two cards and the edge of the next, so it's clear the row slides.
  const cardW = Math.floor((width - PAD - GAP * 2) / 2.3);
  const { catalog, loaded, failed, replays, replaysLoaded } = useCatalog();
  const { units } = usePrefs();
  const [visits, setVisits] = useState<Visits | null>(null);
  const [game, setGame] = useState<GuessData | null>(null);
  const owned = catalog.sets.flatMap((s) => s.cards.filter((c) => c.owned));
  const recent = [...owned].sort((a, b) => (b.adoptedAt ?? '').localeCompare(a.adoptedAt ?? ''));
  const [topics, setTopics] = useState<Topic[]>([]);
  const { passes } = useQuizPasses();
  const ideas = bigIdeas(topics);
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<'cards' | 'play'>(params.view === 'play' ? 'play' : 'cards');
  useEffect(() => {
    if (params.view === 'play' || params.view === 'cards') setView(params.view);
  }, [params.view]);
  const [todayOpen, setTodayOpen] = useState(false);
  const quizzes = useMemo(
    () =>
      quizzesToTry(
        owned.map((e) => e.animal),
        passes.species,
      ).map((q) => ({ ...q, art: owned.find((e) => e.animal.species_id === q.speciesId)?.art ?? null })),
    [owned, passes.species],
  );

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
      <View style={styles.switch}>
        <Segmented
          options={[
            { id: 'cards', label: 'My cards' },
            { id: 'play', label: 'Learn & play' },
          ]}
          value={view}
          onChange={setView}
        />
      </View>

      {view === 'play' ? (
        <LearnPlay
          ideas={ideas}
          passedTopics={passes.topics}
          quizzes={quizzes}
          stars={stars}
          badgeTitle={badgesEarned.length ? badgesEarned[badgesEarned.length - 1].title : null}
          badgeCount={badgesEarned.length}
          canBattle={owned.length > 0}
        />
      ) : (
        <>
          {today.length > 0 ? (
            <View style={styles.today}>
              <Pressable onPress={() => router.push(today[0].href as never)} style={styles.todayRow} accessibilityRole="button">
                <Icon name="route" size={18} color={colors.primary} />
                <Text style={styles.todayText} numberOfLines={2}>
                  {today[0].text}
                </Text>
                <Icon name="chevron" size={16} color={colors.muted} />
              </Pressable>
              {todayOpen
                ? today.slice(1).map((l) => (
                    <Pressable key={l.animalId} onPress={() => router.push(l.href as never)} style={styles.todayRow} accessibilityRole="button">
                      <Icon name="route" size={18} color={colors.primary} />
                      <Text style={styles.todayText}>{l.text}</Text>
                      <Icon name="chevron" size={16} color={colors.muted} />
                    </Pressable>
                  ))
                : null}
              {today.length > 1 && !todayOpen ? (
                <Pressable onPress={() => setTodayOpen(true)} style={styles.todayRow} accessibilityRole="button">
                  <Text style={styles.todayMore}>+{today.length - 1} more</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {!loaded ? (
            <>
              <View style={[styles.collected, { flexDirection: 'row', marginTop: 28 }]}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} width={cardW} height={cardW * MINI_RATIO} round={22} />
                ))}
              </View>
              <View style={styles.sets}>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} width={width - PAD * 2} height={86} round={22} />
                ))}
              </View>
            </>
          ) : null}

          {loaded && failed && catalog.total === 0 ? (
            <Text style={styles.note}>Your cards couldn't load. Check your connection and come back to this tab.</Text>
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
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.collected}>
                {recent.map((entry) => (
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
              </ScrollView>
            </>
          ) : null}

          {loaded ? (
            <>
              <Text style={styles.h2}>Habitat sets</Text>
              <View style={[styles.sets, { marginTop: 0 }]}>
                {catalog.sets.map((set) => (
                  <SetRow key={set.id} set={set} onPress={() => router.push(`/set/${set.id}`)} />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD },
  h1: { fontFamily: font.display, fontSize: 38, color: colors.ink },
  countPill: { backgroundColor: colors.tan, borderRadius: 999, paddingHorizontal: 14, height: 34, justifyContent: 'center' },
  countText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  switch: { paddingHorizontal: PAD, marginTop: 14 },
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
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  // Room above and below for the medallion and the card's edge, which the row would clip.
  collected: { gap: GAP, paddingHorizontal: PAD, paddingTop: 6, paddingBottom: 4 },
  today: {
    marginHorizontal: PAD,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  todayMore: { fontFamily: font.bold, fontSize: 15, color: colors.primaryDark, paddingLeft: 28 },
  todayText: { flex: 1, fontFamily: font.bold, fontSize: 15, color: colors.inkSoft, lineHeight: 20 },
});
