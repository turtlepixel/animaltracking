import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cardStats, compareStat, dealRounds, STATS, type CardStats, type StatId } from '@/battle';
import type { CardEntry } from '@/cardCatalog';
import { Button } from '@/components/Button';
import { CardFront } from '@/components/card/CardFront';
import { LockedCard } from '@/components/card/LockedCard';
import { FullScreenError } from '@/components/FullScreenError';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { haptic } from '@/haptics';
import { usePrefs } from '@/prefs';
import { colors, font, line } from '@/theme';
import { formatDistance } from '@/units';
import { useCatalog } from '@/useCatalog';
import { loadJourney } from '@/useReplays';

interface Round {
  mine: CardEntry;
  wild: CardEntry;
  day: number;
  mineStats: CardStats;
  wildStats: CardStats;
}

type Outcome = 'win' | 'lose' | 'draw';

/** How many wild animals to load tracks for when dealing (some may have none). */
const WILD_POOL = 8;

/**
 * Head to head: your cards against wild animals you don't own yet, round by
 * round, with real numbers from their tags. Both cards play at the same day of
 * their journeys (yours at today's replay day), so nothing past today shows.
 */
export default function Battle() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { units } = usePrefs();
  const { catalog, replays, replaysLoaded } = useCatalog();
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<StatId | null>(null);
  const [results, setResults] = useState<Outcome[]>([]);
  const [noWild, setNoWild] = useState(false);
  // One answer per round, even on a double tap (state updates land a render later).
  const answered = useRef(false);
  // Only the newest deal may set the table.
  const dealNo = useRef(0);

  const deal = useCallback(async () => {
    const me = ++dealNo.current;
    answered.current = false;
    setRounds(null);
    setI(0);
    setPicked(null);
    setResults([]);
    const all = catalog.sets.flatMap((s) => s.cards);
    const mine = all.filter((e) => replays.has(e.animal.id));
    const wildIds = all
      .filter((e) => !e.owned)
      .map((e) => e.animal.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, WILD_POOL);
    const tracks = new Map<string, Awaited<ReturnType<typeof loadJourney>>>();
    await Promise.all(wildIds.map(async (id) => tracks.set(id, await loadJourney(id))));
    if (me !== dealNo.current) return;
    setNoWild(wildIds.length === 0);
    const playable = wildIds.filter((id) => (tracks.get(id)?.points.length ?? 0) >= 2);
    const out: Round[] = [];
    for (const pair of dealRounds(
      mine.map((e) => e.animal.id),
      playable,
    )) {
      const info = replays.get(pair.mine)!;
      const pts = info.journey.points;
      const wildPts = tracks.get(pair.wild)!.points;
      const offset = info.replay.trackTime - pts[0].t;
      out.push({
        mine: catalog.byId.get(pair.mine)!,
        wild: catalog.byId.get(pair.wild)!,
        day: info.replay.day,
        mineStats: cardStats(pts, info.replay.trackTime),
        wildStats: cardStats(wildPts, wildPts[0].t + Math.min(offset, wildPts[wildPts.length - 1].t - wildPts[0].t)),
      });
    }
    setRounds(out);
  }, [catalog, replays]);

  // Deal once your replays are in; later catalog refreshes don't reshuffle a game in progress.
  const dealt = useRef(false);
  useEffect(() => {
    if (!replaysLoaded || dealt.current) return;
    dealt.current = true;
    deal();
  }, [replaysLoaded, deal]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  if (!replaysLoaded || !rounds) return <DetailSkeleton />;
  if (rounds.length === 0) {
    return replays.size === 0 ? (
      <FullScreenError
        title="Collect a card to play"
        detail="Head to head plays your own animals against wild ones, using real numbers from their tags."
        onOk={close}
        okLabel="Back"
      />
    ) : noWild ? (
      <FullScreenError
        title="You've collected every animal!"
        detail="Head to head plays your cards against animals you don't have yet, and there are none left. Amazing."
        onOk={close}
        okLabel="Back"
      />
    ) : (
      <FullScreenError
        title="The game couldn't start"
        detail="Check your connection and try again."
        onOk={deal}
        okLabel="Try again"
        secondary={{ label: 'Close', onPress: close }}
      />
    );
  }

  const won = results.filter((r) => r === 'win').length;
  const lost = results.filter((r) => r === 'lose').length;

  if (results.length === rounds.length && !picked) {
    return (
      <View style={[styles.fill, styles.center, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.title}>{won > lost ? 'You won!' : won < lost ? 'The wild cards won this time' : "It's a draw!"}</Text>
        <Text style={styles.score}>
          {won} – {lost}
        </Text>
        <Text style={styles.text}>Every number came from a real tag. Follow your animals and their stats grow day by day.</Text>
        <Button label="Play again" onPress={deal} style={styles.button} />
        <Button label="Done" variant="secondary" onPress={close} style={styles.button} />
      </View>
    );
  }

  const r = rounds[i];
  const wildTurn = i % 2 === 1;
  const outcome = picked ? compareStat(picked, r.mineStats, r.wildStats) : null;
  const cardW = Math.min(170, (width - 18 * 2 - 14) / 2);
  const wildEntry = { ...r.wild, owned: true };

  function choose(stat: StatId) {
    if (answered.current) return;
    answered.current = true;
    const o = compareStat(stat, r.mineStats, r.wildStats);
    haptic(o === 'win' ? 'success' : 'light');
    setPicked(stat);
    setResults((xs) => [...xs, o]);
  }

  function next() {
    if (!answered.current) return;
    answered.current = false;
    setPicked(null);
    setI((n) => n + 1);
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.top}>
        <RoundButton icon="close" accessibilityLabel="Close the game" onPress={close} size={42} />
        <Text style={styles.kicker}>
          Round {i + 1} of {rounds.length}
        </Text>
        <Text style={styles.tally}>
          You {won} · Wild {lost}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: insets.bottom + 30 }}>
        <View style={styles.cards}>
          <View style={styles.cardCol}>
            <Text style={styles.cardLabel}>Yours</Text>
            <CardFront entry={r.mine} width={cardW} size="mini" detail="species" />
          </View>
          <View style={styles.cardCol}>
            <Text style={styles.cardLabel}>Wild card</Text>
            {picked ? <CardFront entry={wildEntry} width={cardW} size="mini" detail="species" /> : <LockedCard entry={r.wild} width={cardW} />}
          </View>
        </View>
        <Text style={styles.note}>
          {r.day <= 1 ? `${r.mine.animal.name} has only just started: everything is still 0!` : `Both animals after ${r.day} days of their journeys`}
        </Text>

        <View style={styles.stats}>
          {STATS.map((s) => {
            const res = picked === s.id ? outcome : null;
            return (
              <Pressable
                key={s.id}
                onPress={() => choose(s.id)}
                disabled={!!picked || wildTurn}
                accessibilityRole="button"
                accessibilityLabel={`${s.label}: ${formatDistance(r.mineStats[s.id], units)}`}
                style={[styles.stat, res === 'win' && styles.statWin, res === 'lose' && styles.statLose, res === 'draw' && styles.statDraw]}
              >
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={styles.statValue}>{formatDistance(r.mineStats[s.id], units)}</Text>
                {picked ? <Text style={styles.statWild}>{formatDistance(r.wildStats[s.id], units)}</Text> : null}
              </Pressable>
            );
          })}
        </View>

        {picked ? (
          <>
            <Text style={styles.result}>
              {outcome === 'win'
                ? `${r.mine.animal.name} wins this round!`
                : outcome === 'lose'
                  ? `${r.wild.animal.name} wins this round.`
                  : 'Too close to call!'}
            </Text>
            <Button label={i + 1 < rounds.length ? 'Next round' : 'See who won'} onPress={next} style={styles.button} />
          </>
        ) : wildTurn ? (
          <>
            <Text style={styles.hint}>The wild card picks a stat this round.</Text>
            <Button label="Turn it over" onPress={() => choose(STATS[Math.floor(Math.random() * STATS.length)].id)} style={styles.button} />
          </>
        ) : (
          <Text style={styles.hint}>Pick the stat you think {r.mine.animal.name} wins.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  center: { alignItems: 'center', gap: 14, paddingHorizontal: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  kicker: { flex: 1, fontFamily: font.display, fontSize: 20, color: colors.ink },
  tally: { fontFamily: font.bold, fontSize: 15, color: colors.inkSoft },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: 14 },
  cardCol: { alignItems: 'center', gap: 6 },
  cardLabel: { fontFamily: font.bold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  note: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
  stats: { gap: 10 },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: line,
    borderBottomWidth: 4,
  },
  statWin: { backgroundColor: colors.primaryTint, borderColor: colors.primary },
  statLose: { backgroundColor: colors.sandDim },
  statDraw: { backgroundColor: colors.goldTint, borderColor: colors.gold },
  statLabel: { flex: 1, fontFamily: font.display, fontSize: 17, color: colors.ink },
  statValue: { fontFamily: font.extrabold, fontSize: 17, color: colors.ink },
  statWild: { fontFamily: font.bold, fontSize: 15, color: colors.muted, minWidth: 70, textAlign: 'right' },
  result: { fontFamily: font.display, fontSize: 22, color: colors.ink, textAlign: 'center' },
  hint: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
  title: { fontFamily: font.display, fontSize: 30, color: colors.ink, textAlign: 'center' },
  score: { fontFamily: font.display, fontSize: 48, color: colors.primary },
  text: { fontFamily: font.semibold, fontSize: 17, lineHeight: 25, color: colors.inkSoft, textAlign: 'center', marginBottom: 6 },
  button: { alignSelf: 'stretch' },
});
