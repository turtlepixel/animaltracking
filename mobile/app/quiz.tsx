import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getQuiz, getSpecies, getTopic, recordQuizPass } from '@/api';
import { Button } from '@/components/Button';
import { FullScreenError } from '@/components/FullScreenError';
import { ExpertSeal } from '@/components/learn/ExpertSeal';
import { QuizCard } from '@/components/learn/QuizCard';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { haptic } from '@/haptics';
import type { Subject } from '@/learn';
import { answer, next, startQuiz, type QuizQuestion, type QuizState } from '@/quiz';
import { stopSpeaking } from '@/speech';
import { colors, font } from '@/theme';

type Save = 'idle' | 'saving' | 'saved' | 'failed' | 'notOwner';

/** Three questions about one species or topic. Opened as /quiz?species=<id> or /quiz?topic=<id>. */
export default function QuizScreen() {
  const params = useLocalSearchParams<{ species?: string; topic?: string }>();
  const subject: Subject | null = params.species ? { speciesId: String(params.species) } : params.topic ? { topicId: String(params.topic) } : null;
  const insets = useSafeAreaInsets();
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [name, setName] = useState('');
  const [state, setState] = useState<QuizState>(startQuiz());
  const [save, setSave] = useState<Save>('idle');
  const pop = useRef(new Animated.Value(0)).current;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  useEffect(() => {
    stopSpeaking();
    if (!subject) {
      setQuestions([]);
      return;
    }
    const title =
      'speciesId' in subject
        ? getSpecies(subject.speciesId).then((s) => s?.common_name ?? '')
        : getTopic(subject.topicId).then((t) => t?.title ?? '');
    Promise.all([getQuiz(subject), title.catch(() => '')]).then(([q, n]) => {
      setQuestions(q);
      setName(n);
    });
    // The subject comes from the route and doesn't change while the screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.species, params.topic]);

  const saveIt = useCallback(async () => {
    if (!subject) return;
    setSave('saving');
    try {
      await recordQuizPass(subject);
      setSave('saved');
      haptic('celebrate');
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
    } catch (e) {
      setSave(/not_owner/.test(String((e as Error).message)) ? 'notOwner' : 'failed');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.species, params.topic, pop]);

  useEffect(() => {
    if (state.status === 'passed' && save === 'idle') saveIt();
  }, [state.status, save, saveIt]);

  if (questions === null) return <DetailSkeleton />;
  if (questions.length === 0)
    return (
      <FullScreenError
        title="This quiz isn't ready yet"
        detail="Try again later, or read the fact cards in the meantime."
        onOk={close}
        okLabel="Back"
      />
    );

  const total = questions.length;
  const done = state.index + (state.status === 'asking' ? 0 : 1);

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 10 }]}>
      <View style={styles.top}>
        <RoundButton icon="close" accessibilityLabel="Close the quiz" onPress={close} size={42} />
        <View style={{ flex: 1 }}>
          <ProgressBar value={done / total} color={colors.primary} track={colors.primaryTint} height={12} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}>
        {state.status !== 'passed' ? (
          <QuizCard
            question={questions[state.index]}
            number={state.index + 1}
            total={total}
            state={state}
            onAnswer={(c) => setState((s) => answer(s, questions, c))}
            onNext={() => setState((s) => next(s, questions))}
          />
        ) : (
          <View style={styles.passed}>
            {save === 'saved' ? (
              <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }], opacity: pop }}>
                <ExpertSeal size={120} />
              </Animated.View>
            ) : null}
            {save === 'saved' ? (
              <>
                <Text style={styles.title}>Quiz complete!</Text>
                <Text style={styles.text}>{name ? `You earned the ${name} expert sticker.` : 'You earned an expert sticker.'}</Text>
                <Button label="Done" onPress={close} style={styles.button} />
              </>
            ) : save === 'failed' ? (
              <>
                <Text style={styles.title}>We couldn't save your sticker</Text>
                <Text style={styles.text}>Your answers are fine. Check your connection, then try saving again.</Text>
                <Button label="Try again" onPress={saveIt} style={styles.button} />
                <Button label="Close" variant="secondary" onPress={close} style={styles.button} />
              </>
            ) : save === 'notOwner' ? (
              <>
                <Text style={styles.title}>Nice work!</Text>
                <Text style={styles.text}>{`Collect a ${name || 'keepsake for this animal'} to earn its expert sticker.`}</Text>
                <Button label="Close" onPress={close} style={styles.button} />
              </>
            ) : (
              <>
                <Text style={styles.title}>Quiz complete!</Text>
                <Button label="Saving your sticker" loading onPress={() => {}} style={styles.button} />
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  passed: { alignItems: 'center', gap: 12, paddingTop: 40 },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 36, color: colors.ink, textAlign: 'center', marginTop: 12 },
  text: { fontFamily: font.semibold, fontSize: 17, lineHeight: 25, color: colors.inkSoft, textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: 6 },
});
