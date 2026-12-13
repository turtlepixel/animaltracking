import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAdoption, getAnimal } from '@/api';
import { Button } from '@/components/Button';
import { FullScreenError } from '@/components/FullScreenError';
import { GuessMap } from '@/components/GuessMap';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { Stars } from '@/components/Stars';
import { predictionState, type LatLng, type Prediction } from '@/guess';
import { getGuessData, savePrediction, settlePrediction } from '@/guessStore';
import { haptic } from '@/haptics';
import { usePrefs } from '@/prefs';
import { DAY_MS, replayAt } from '@/replay';
import { colors, font } from '@/theme';
import type { Adoption, Animal, Journey } from '@/types';
import { formatDistance } from '@/units';
import { loadJourney } from '@/useReplays';

const WEEK = 7 * DAY_MS;

function dayName(t: number) {
  return new Date(t).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

/**
 * "Where will it be in a week?" for an animal you own. The guess is checked
 * only when the replay reaches that day, so nothing about the future shows.
 */
export default function Predict() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const animalId = String(id);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { units } = usePrefs();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [adoption, setAdoption] = useState<Adoption | null | undefined>(undefined);
  const [journey, setJourney] = useState<Journey | null | undefined>(undefined);
  const [open, setOpen] = useState<Prediction | null | undefined>(undefined);
  const [guess, setGuess] = useState<LatLng | null>(null);
  // Saving a guess or collecting stars happens once, even on a double tap.
  const saving = useRef(false);

  const reload = useCallback(() => {
    getGuessData().then((d) => setOpen(d.predictions[animalId] ?? null));
  }, [animalId]);

  useEffect(() => {
    getAnimal(animalId)
      .then(setAnimal)
      .catch(() => {});
    getAdoption(animalId)
      .then(setAdoption)
      .catch(() => setAdoption(null));
    loadJourney(animalId).then(setJourney);
    reload();
  }, [animalId, reload]);

  const adoptedAt = adoption ? Date.parse(adoption.adopted_at) : NaN;
  const replay = useMemo(
    () => (journey && Number.isFinite(adoptedAt) ? replayAt(journey.points, adoptedAt, Date.now()) : null),
    [journey, adoptedAt],
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  if (adoption === undefined || journey === undefined || open === undefined) return <DetailSkeleton />;
  if (!adoption || !journey || !replay) {
    return (
      <FullScreenError title="Nothing to guess here" detail="You can make a guess for animals in your collection." onOk={close} okLabel="Back" />
    );
  }

  const name = animal?.name ?? 'your animal';
  const first = journey.points[0].t;
  const last = journey.points[journey.points.length - 1].t;
  const state = open ? predictionState(open, journey.points, replay.trackTime) : null;
  const tooLate = !open && replay.trackTime + WEEK > last;

  function lockIn() {
    if (!guess || !replay || saving.current) return;
    saving.current = true;
    const p: Prediction = { animalId, guess, startT: replay.trackTime, dueT: replay.trackTime + WEEK, madeAt: Date.now() };
    haptic('success');
    savePrediction(p)
      .then(reload)
      .finally(() => (saving.current = false));
  }

  async function collect(stars: number) {
    if (saving.current) return;
    saving.current = true;
    try {
      await settlePrediction(animalId, stars);
      setGuess(null);
      reload();
    } finally {
      saving.current = false;
    }
  }

  let body: React.ReactNode;
  if (state?.ready) {
    body = (
      <>
        <Text style={styles.question}>Your guess for {name} is ready!</Text>
        <GuessMap
          shown={replay.path.filter((p) => p.t <= open!.startT)}
          avatar={animal?.hero_image ?? null}
          guess={open!.guess}
          reveal={{ week: state.week, actual: state.actual }}
          height={Math.round(height * 0.45)}
        />
        <View style={styles.result}>
          <Stars n={state.stars} />
          <Text style={styles.text}>
            {state.stars === 3 ? 'Bullseye! ' : state.stars === 0 ? 'Good try! ' : 'Nice! '}
            Your pin was {formatDistance(Math.round(state.offKm), units)} away. {name} really moved {formatDistance(Math.round(state.movedKm), units)}{' '}
            that week.
          </Text>
          <Button label="Collect your stars" onPress={() => collect(state.stars)} style={styles.button} />
        </View>
      </>
    );
  } else if (open) {
    body = (
      <>
        <Text style={styles.question}>Your pin is in!</Text>
        <GuessMap shown={replay.path} avatar={animal?.hero_image ?? null} guess={open.guess} height={Math.round(height * 0.45)} />
        <Text style={styles.text}>
          Come back on {dayName(adoptedAt + (open.dueT - first))} to see where {name} really went.
        </Text>
        <Button label="Back to the journey" variant="secondary" onPress={close} style={styles.button} />
      </>
    );
  } else if (tooLate) {
    body = (
      <>
        <Text style={styles.question}>{name}'s journey is nearly over</Text>
        <Text style={styles.text}>There isn't a whole week of the record left to guess about. Try a quick game with other animals instead.</Text>
        <Button label="Play Where next?" onPress={() => router.replace('/play')} style={styles.button} />
      </>
    );
  } else {
    body = (
      <>
        <Text style={styles.question}>Where will {name} be in a week?</Text>
        <GuessMap shown={replay.path} avatar={animal?.hero_image ?? null} guess={guess} onGuess={setGuess} height={Math.round(height * 0.45)} />
        <Text style={styles.hint}>
          {guess ? 'Happy with your pin? Tap somewhere else to move it.' : 'Look at the path so far, then tap the map to drop your pin.'}
        </Text>
        <Button label="Lock it in" onPress={lockIn} disabled={!guess} style={styles.button} />
      </>
    );
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.top}>
        <RoundButton icon="close" accessibilityLabel="Close" onPress={close} size={42} />
        <Text style={styles.kicker}>Where next?</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: insets.bottom + 30 }}>{body}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  kicker: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  question: { fontFamily: font.display, fontSize: 24, lineHeight: 30, color: colors.ink },
  hint: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
  text: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft, textAlign: 'center' },
  result: { alignItems: 'center', gap: 10 },
  button: { alignSelf: 'stretch' },
});
