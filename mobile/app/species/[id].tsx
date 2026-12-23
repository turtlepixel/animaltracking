import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAllSpecies, getLearnCards, getProductForSpecies, getQuiz, getSpecies } from '@/api';
import { biomeLabel } from '@/biomes';
import { Button } from '@/components/Button';
import { SET_STYLE } from '@/components/card/cardStyle';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { IucnScale } from '@/components/IucnScale';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { DetailSkeleton } from '@/components/Skeleton';
import { ExpertSeal } from '@/components/learn/ExpertSeal';
import { FactCards } from '@/components/learn/FactCards';
import { SourcesList } from '@/components/learn/SourcesList';
import { firstOwnedOf } from '@/cardCatalog';
import { normalizeIucn } from '@/iucn';
import { neighbours, quizAccess, sourceNames, type LearnCard } from '@/learn';
import type { QuizQuestion } from '@/quiz';
import { useCatalog } from '@/useCatalog';
import { useQuizPasses } from '@/useQuizPasses';
import { colors, font, habitat, line } from '@/theme';
import type { Species } from '@/types';

/**
 * One animal's encyclopedia page: learn (fact cards), prove it (the quiz, for
 * animals you've collected), then the field notes and neighbours to discover.
 * Facts are open to everyone.
 */
export default function SpeciesGuide() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [sp, setSp] = useState<Species | null>(null);
  const [cards, setCards] = useState<LearnCard[]>([]);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [all, setAll] = useState<Species[]>([]);
  const [opening, setOpening] = useState(false);
  const { catalog, loaded: catalogLoaded, failed: catalogFailed } = useCatalog();
  const { passes, loaded: passesLoaded } = useQuizPasses();

  useEffect(() => {
    const speciesId = String(id);
    getSpecies(speciesId)
      .then(setSp)
      .catch(() => {});
    getLearnCards({ speciesId }).then(setCards);
    getQuiz({ speciesId }).then(setQuiz);
    getAllSpecies()
      .then(setAll)
      .catch(() => {});
  }, [id]);

  const mine = useMemo(() => (sp ? firstOwnedOf(catalog, sp.id) : null), [catalog, sp]);
  const nearby = useMemo(() => (sp ? neighbours(all, sp) : []), [all, sp]);

  if (!sp) return <DetailSkeleton />;

  const t = habitat[sp.biome ?? 'other'];
  const threats = [...(sp.threats ?? [])].sort((a, b) => b.severity - a.severity);
  // Ownership and stickers are unknown until loaded (or when offline): show no quiz block rather than a wrong one.
  const access = quizAccess({
    hasQuiz: quiz.length > 0,
    owned: catalogLoaded && !catalogFailed ? !!mine : null,
    passed: passesLoaded ? passes.species.has(sp.id) : null,
    needsOwnership: true,
  });
  const openQuiz = () => router.push(`/quiz?species=${sp.id}`);

  async function keepsake() {
    if (!sp) return;
    setOpening(true);
    try {
      const product = await getProductForSpecies(sp.id);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        {/* Photo with the back button over it */}
        <View style={[styles.hero, { height: insets.top + 250, backgroundColor: t.tint }]}>
          {sp.hero_image ? <FadeImage source={{ uri: sp.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          <RoundButton
            icon="back"
            accessibilityLabel="Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))}
            style={{ position: 'absolute', top: insets.top + 10, left: 18 }}
          />
        </View>

        <View style={styles.body}>
          <Text style={styles.kicker}>Species guide</Text>
          <Text style={styles.name}>{sp.common_name}</Text>
          {sp.scientific_name ? <Text style={styles.sci}>{sp.scientific_name}</Text> : null}
          {sp.biome ? <Chip tone={sp.biome} icon={SET_STYLE[sp.biome].icon} label={biomeLabel(sp.biome)} /> : null}

          {cards.length > 0 ? <FactCards cards={cards} fallbackImage={sp.card_painting ?? null} tone={t} /> : null}

          {access === 'open' ? <Button label={`Take the ${sp.common_name} quiz`} onPress={openQuiz} /> : null}
          {access === 'passed' ? (
            <View style={styles.passed}>
              <ExpertSeal size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.passedTitle}>{sp.common_name} expert</Text>
                <Text style={styles.passedText}>You passed the quiz and earned its sticker.</Text>
              </View>
              <Button label="Again" size="sm" variant="secondary" onPress={openQuiz} />
            </View>
          ) : null}
          {access === 'locked' ? (
            <View style={styles.locked}>
              <Icon name="lock" size={20} color={colors.inkSoft} />
              <Text style={styles.lockedText}>Collect this animal to take its quiz and earn the expert sticker.</Text>
            </View>
          ) : null}

          <Text style={styles.h2}>Field notes</Text>
          <View style={styles.facts}>
            <Fact icon="wave" label="Lives in" value={sp.habitat} bg={habitat.ocean.tint} ink={habitat.ocean.ink} />
            <Fact icon="leaf" label="Eats" value={sp.diet} bg={habitat.forest.tint} ink={habitat.forest.ink} />
          </View>

          <Card title="Conservation status" icon="shield">
            <IucnScale code={normalizeIucn(sp.iucn_status)} />
          </Card>

          {sp.range_description ? (
            <Card title="Where it roams" icon="route">
              <Text style={styles.text}>{sp.range_description}</Text>
            </Card>
          ) : null}

          {cards.length === 0 && sp.fun_facts?.length ? (
            <View style={styles.fun}>
              <View style={styles.cardHead}>
                <Icon name="bulb" size={22} color={colors.goldInk} />
                <Text style={styles.cardTitle}>Did you know?</Text>
              </View>
              {sp.fun_facts.map((f) => (
                <Text key={f} style={styles.text}>
                  {f}
                </Text>
              ))}
            </View>
          ) : null}

          {threats.length > 0 ? (
            <Card title="Main threats" icon="info">
              <View style={{ gap: 12 }}>
                {threats.map((th) => (
                  <View key={th.name} style={{ gap: 6 }}>
                    <Text style={styles.threatName}>{th.name}</Text>
                    <ProgressBar value={th.severity / 100} color={colors.terracotta} track={colors.primaryTint} height={8} />
                  </View>
                ))}
              </View>
            </Card>
          ) : null}

          {sp.conservation_notes ? (
            <View style={[styles.notes, { backgroundColor: habitat.forest.tint, borderBottomColor: habitat.forest.main }]}>
              <View style={styles.cardHead}>
                <Icon name="leaf" size={22} color={habitat.forest.ink} />
                <Text style={[styles.cardTitle, { color: habitat.forest.ink }]}>How it's being protected</Text>
              </View>
              <Text style={styles.text}>{sp.conservation_notes}</Text>
            </View>
          ) : null}

          {nearby.length > 0 && sp.biome ? (
            <>
              <Text style={styles.h2}>{biomeLabel(sp.biome)} neighbours</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }} style={{ marginHorizontal: -18 }}>
                <View style={{ width: 4 }} />
                {nearby.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => router.push(`/species/${n.id}`)}
                    accessibilityRole="button"
                    accessibilityLabel={n.common_name}
                    style={({ pressed }) => [styles.neighbour, pressed && { transform: [{ scale: 0.96 }] }]}
                  >
                    <View style={[styles.circle, { borderColor: t.main, backgroundColor: t.tint }]}>
                      {n.hero_image ? <FadeImage source={{ uri: n.hero_image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                    </View>
                    <Text style={styles.neighbourName} numberOfLines={2}>
                      {n.common_name}
                    </Text>
                  </Pressable>
                ))}
                <View style={{ width: 4 }} />
              </ScrollView>
            </>
          ) : null}

          <SourcesList names={sourceNames(cards, quiz)} />

          {mine ? (
            <Button
              label={`Follow ${mine.animal.name}'s journey`}
              onPress={() => router.push(`/journey/${mine.animal.id}`)}
              style={{ marginTop: 8 }}
            />
          ) : (
            <Button label={`See the ${sp.common_name} keepsake`} loading={opening} onPress={keepsake} style={{ marginTop: 8 }} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ icon, label, value, bg, ink }: { icon: IconName; label: string; value: string | null; bg: string; ink: string }) {
  return (
    <View style={[styles.fact, { backgroundColor: bg }]}>
      <Icon name={icon} size={22} color={ink} />
      <Text style={[styles.factLabel, { color: ink }]}>{label}</Text>
      <Text style={styles.factValue}>{value ?? 'Not recorded yet'}</Text>
    </View>
  );
}

function Card({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <View style={styles.edge}>
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name={icon} size={22} color={colors.ink} />
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  hero: { overflow: 'hidden' },
  body: {
    marginTop: -26,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: colors.cream,
    paddingHorizontal: 18,
    paddingTop: 22,
    gap: 14,
  },
  kicker: { fontFamily: font.extrabold, fontSize: 14, color: colors.primaryDark },
  name: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: colors.ink, marginTop: -12 },
  sci: { fontFamily: font.semibold, fontSize: 16, fontStyle: 'italic', color: colors.inkSoft, marginTop: -12 },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, borderRadius: 22, padding: 14, gap: 4 },
  factLabel: { fontFamily: font.display, fontSize: 16, marginTop: 4 },
  factValue: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  text: { fontFamily: font.semibold, fontSize: 15.5, lineHeight: 23, color: colors.inkSoft },
  fun: { borderRadius: 24, backgroundColor: colors.goldTint, padding: 18, gap: 10 },
  threatName: { fontFamily: font.title, fontSize: 15.5, color: colors.ink },
  notes: { borderRadius: 24, padding: 18, gap: 10, borderBottomWidth: 4 },
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, marginTop: 14 },
  passed: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.goldTint, borderRadius: 22, padding: 14 },
  passedTitle: { fontFamily: font.display, fontSize: 17, lineHeight: 21, color: colors.ink },
  passedText: { fontFamily: font.semibold, fontSize: 13.5, lineHeight: 18, color: colors.inkSoft },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.tan, borderRadius: 20, padding: 14 },
  lockedText: { flex: 1, fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft },
  neighbour: { width: 84, alignItems: 'center' },
  circle: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, overflow: 'hidden' },
  neighbourName: { fontFamily: font.title, fontSize: 13.5, lineHeight: 16, color: colors.ink, textAlign: 'center', marginTop: 6 },
});
