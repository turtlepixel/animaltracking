import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getLearnCards, getQuiz, getTopic } from '@/api';
import { biomeLabel } from '@/biomes';
import { BiomeScene } from '@/components/art/BiomeScene';
import { Button } from '@/components/Button';
import { FadeImage } from '@/components/FadeImage';
import { FullScreenError } from '@/components/FullScreenError';
import { Icon, type IconName } from '@/components/Icon';
import { ExpertSeal } from '@/components/learn/ExpertSeal';
import { FactCards } from '@/components/learn/FactCards';
import { SourcesList } from '@/components/learn/SourcesList';
import { toneColors } from '@/components/learn/tone';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { quizAccess, sourceNames, type LearnCard, type Topic } from '@/learn';
import type { QuizQuestion } from '@/quiz';
import { colors, font, habitat } from '@/theme';
import type { Species } from '@/types';
import { useQuizPasses } from '@/useQuizPasses';

/** A topic page: a big idea or a habitat, told in fact cards, with a quiz anyone can take and the animals in the story. */
export default function TopicPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [topic, setTopic] = useState<Topic | null | undefined>(undefined);
  const [cards, setCards] = useState<LearnCard[]>([]);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [all, setAll] = useState<Species[]>([]);
  const { passes, loaded: passesLoaded } = useQuizPasses();

  useEffect(() => {
    const topicId = String(id);
    getTopic(topicId).then(setTopic);
    getLearnCards({ topicId }).then(setCards);
    getQuiz({ topicId }).then(setQuiz);
    getAllSpecies()
      .then(setAll)
      .catch(() => {});
  }, [id]);

  const animals = useMemo(() => {
    const ids = new Set(topic?.speciesIds ?? []);
    return all.filter((s) => ids.has(s.id));
  }, [all, topic]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/cards'));
  if (topic === undefined) return <DetailSkeleton />;
  if (topic === null)
    return <FullScreenError title="We couldn't open this page" detail="Check your connection and try again." onOk={back} okLabel="Back" />;

  const t = toneColors(topic.tone);
  const access = quizAccess({
    hasQuiz: quiz.length > 0,
    owned: false,
    passed: passesLoaded ? passes.topics.has(topic.id) : null,
    needsOwnership: false,
  });
  const openQuiz = () => router.push(`/quiz?topic=${topic.id}`);

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <View style={[styles.hero, { height: insets.top + 230, backgroundColor: t.tint }]}>
          {topic.heroImage ? (
            <FadeImage source={{ uri: topic.heroImage }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : topic.biome ? (
            <BiomeScene biome={topic.biome} />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.iconHero]}>
              <Icon name={topic.icon as IconName} size={110} color={t.main} />
            </View>
          )}
          <RoundButton icon="back" accessibilityLabel="Back" onPress={back} style={{ position: 'absolute', top: insets.top + 10, left: 16 }} />
        </View>

        <View style={styles.body}>
          <Text style={[styles.kicker, { color: t.ink }]}>{topic.biome ? biomeLabel(topic.biome) : 'Big idea'}</Text>
          <Text style={styles.title}>{topic.title}</Text>
          {topic.summary ? <Text style={styles.summary}>{topic.summary}</Text> : null}

          {cards.length > 0 ? (
            <FactCards cards={cards} fallbackImage={null} tone={t} />
          ) : (
            <View style={styles.soon}>
              <Text style={styles.soonText}>The fact cards for this page are on their way.</Text>
            </View>
          )}

          {access === 'open' ? <Button label="Take the quiz" onPress={openQuiz} /> : null}
          {access === 'passed' ? (
            <View style={styles.passed}>
              <ExpertSeal size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.passedTitle}>Quiz passed</Text>
                <Text style={styles.passedText}>You earned this page's sticker.</Text>
              </View>
              <Button label="Again" size="sm" variant="secondary" onPress={openQuiz} />
            </View>
          ) : null}

          {animals.length > 0 ? (
            <>
              <Text style={styles.h2}>Animals in this story</Text>
              <View style={styles.animals}>
                {animals.map((s) => {
                  const h = habitat[s.biome ?? 'other'];
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => router.push(`/species/${s.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={s.common_name}
                      style={({ pressed }) => [styles.animal, pressed && { transform: [{ scale: 0.96 }] }]}
                    >
                      <View style={[styles.circle, { borderColor: h.main, backgroundColor: h.tint }]}>
                        {s.hero_image ? <FadeImage source={{ uri: s.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                      </View>
                      <Text style={styles.animalName} numberOfLines={2}>
                        {s.common_name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          <SourcesList names={sourceNames(cards, quiz)} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  hero: { overflow: 'hidden' },
  iconHero: { alignItems: 'center', justifyContent: 'center', paddingTop: 30 },
  body: {
    marginTop: -26,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: colors.cream,
    paddingHorizontal: 18,
    paddingTop: 22,
    gap: 14,
  },
  kicker: { fontFamily: font.extrabold, fontSize: 14 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: colors.ink, marginTop: -10 },
  summary: { fontFamily: font.semibold, fontSize: 16.5, lineHeight: 24, color: colors.inkSoft, marginTop: -6 },
  soon: { backgroundColor: colors.tan, borderRadius: 20, padding: 16 },
  soonText: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft, textAlign: 'center' },
  passed: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.goldTint, borderRadius: 22, padding: 14 },
  passedTitle: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  passedText: { fontFamily: font.semibold, fontSize: 13.5, lineHeight: 18, color: colors.inkSoft },
  h2: { fontFamily: font.display, fontSize: 22, color: colors.ink, marginTop: 10 },
  animals: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  animal: { width: 84, alignItems: 'center' },
  circle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, overflow: 'hidden' },
  animalName: { fontFamily: font.title, fontSize: 13.5, lineHeight: 16, color: colors.ink, textAlign: 'center', marginTop: 6 },
});
