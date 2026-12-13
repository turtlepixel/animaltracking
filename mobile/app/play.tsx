import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCatalogAnimals, getMyAnimals } from '@/api';
import { Button } from '@/components/Button';
import { FullScreenError } from '@/components/FullScreenError';
import { GuessMap } from '@/components/GuessMap';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { Stars } from '@/components/Stars';
import { pickRound, starsFor, type LatLng, type Round } from '@/guess';
import { addResult } from '@/guessStore';
import { haptic } from '@/haptics';
import { usePrefs } from '@/prefs';
import { aSpecies, speciesInSentence } from '@/speciesName';
import { colors, font } from '@/theme';
import type { Animal } from '@/types';
import { formatDistance } from '@/units';
import { loadJourney } from '@/useReplays';

const ROUNDS = 3;
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface PlayRound {
  animal: Animal;
  round: Round;
}

/** Up to `ROUNDS` rounds from animals you don't own (your own animals' futures belong to their replay). */
async function buildRounds(): Promise<PlayRound[]> {
  const [animals, mine] = await Promise.all([getCatalogAnimals(), getMyAnimals()]);
  const owned = new Set(mine.map((a) => a.animal_id));
  const pool = animals.filter((a) => !owned.has(a.id)).sort(() => Math.random() - 0.5);
  const out: PlayRound[] = [];
  for (const animal of pool) {
    if (out.length >= ROUNDS) break;
    const j = await loadJourney(animal.id);
    const round = j ? pickRound(j.points) : null;
    if (round) out.push({ animal, round });
  }
  return out;
}

/** "Where next?" quick play: three instant rounds with real animals' recorded journeys. */
export default function Play() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { units } = usePrefs();
  const [rounds, setRounds] = useState<PlayRound[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState<LatLng | null>(null);
  const [locked, setLocked] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  // One lock-in and one 'next' per round, even on a double tap.
  const roundDone = useRef(false);

  const start = useCallback(() => {
    setRounds(null);
    setFailed(false);
    setI(0);
    setGuess(null);
    setLocked(false);
    setScores([]);
    roundDone.current = false;
    buildRounds()
      .then((r) => (r.length ? setRounds(r) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);
  useEffect(start, [start]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  if (failed) {
    return (
      <FullScreenError
        title="The game couldn't start"
        detail="Check your connection and try again."
        onOk={start}
        okLabel="Try again"
        secondary={{ label: 'Close', onPress: close }}
      />
    );
  }
  if (!rounds) return <DetailSkeleton />;

  const finished = scores.length === rounds.length && !locked;
  const cur = rounds[Math.min(i, rounds.length - 1)];
  const result = locked && guess ? starsFor(cur.round.start, cur.round.answer, guess) : null;
  const species = cur.animal.species?.common_name ?? 'Wild animal';

  function lockIn() {
    if (!guess || roundDone.current) return;
    roundDone.current = true;
    const r = starsFor(cur.round.start, cur.round.answer, guess);
    haptic(r.stars >= 2 ? 'success' : 'light');
    setLocked(true);
    setScores((s) => [...s, r.stars]);
    addResult(r.stars);
  }

  function nextRound() {
    if (!roundDone.current) return;
    roundDone.current = false;
    setLocked(false);
    setGuess(null);
    setI((n) => n + 1);
  }

  if (finished) {
    const total = scores.reduce((n, s) => n + s, 0);
    return (
      <View style={[styles.fill, styles.center, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
        <Stars n={Math.round(total / rounds.length)} size={48} />
        <Text style={styles.title}>
          {total} star{total === 1 ? '' : 's'}!
        </Text>
        <Text style={styles.text}>Real animals are full of surprises. Every guess teaches you a little more about how they travel.</Text>
        <Button label="Play again" onPress={start} style={styles.button} />
        <Button label="Done" variant="secondary" onPress={close} style={styles.button} />
      </View>
    );
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.top}>
        <RoundButton icon="close" accessibilityLabel="Close the game" onPress={close} size={42} />
        <View style={{ flex: 1 }}>
          <ProgressBar value={scores.length / rounds.length} color={colors.primary} track={colors.primaryTint} height={12} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: insets.bottom + 30 }}>
        <Text style={styles.kicker}>
          Round {i + 1} of {rounds.length}
        </Text>
        <Text style={styles.question}>
          {locked
            ? `This was ${cur.animal.name}, ${aSpecies(species)}.`
            : `${capitalise(aSpecies(species))} took this path over two weeks. Where was it one week later?`}
        </Text>
        <GuessMap
          shown={cur.round.shown}
          avatar={cur.animal.hero_image ?? null}
          guess={guess}
          onGuess={locked ? undefined : setGuess}
          reveal={locked ? { week: cur.round.week, actual: cur.round.answer } : null}
          height={Math.round(height * 0.45)}
        />
        {result ? (
          <View style={styles.result}>
            <Stars n={result.stars} />
            <Text style={styles.resultText}>
              {result.stars === 3 ? 'Bullseye! ' : result.stars === 0 ? 'Good try! ' : 'Nice! '}
              Your pin was {formatDistance(Math.round(result.offKm), units)} away. It really moved {formatDistance(Math.round(result.movedKm), units)}
              .
            </Text>
            <Button label={i + 1 < rounds.length ? 'Next round' : 'See your stars'} onPress={nextRound} style={styles.button} />
            <Button
              label={`Learn about the ${speciesInSentence(species)}`}
              variant="secondary"
              size="sm"
              onPress={() => router.push(`/species/${cur.animal.species_id}`)}
            />
          </View>
        ) : (
          <>
            <Text style={styles.hint}>{guess ? 'Happy with your pin? Tap somewhere else to move it.' : 'Tap the map to drop your pin.'}</Text>
            <Button label="Lock it in" onPress={lockIn} disabled={!guess} style={styles.button} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  center: { alignItems: 'center', gap: 14, paddingHorizontal: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  kicker: { fontFamily: font.bold, fontSize: 14, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  question: { fontFamily: font.display, fontSize: 22, lineHeight: 28, color: colors.ink },
  hint: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
  result: { alignItems: 'center', gap: 10 },
  resultText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft, textAlign: 'center' },
  title: { fontFamily: font.display, fontSize: 32, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: font.semibold, fontSize: 17, lineHeight: 25, color: colors.inkSoft, textAlign: 'center', marginBottom: 6 },
  button: { alignSelf: 'stretch' },
});
