import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProductForSpecies, getTopics } from '@/api';
import { Button } from '@/components/Button';
import { speciesInSet } from '@/cardCatalog';
import { fillArt, SCENES } from '@/components/art/assets';
import { AnimalCard } from '@/components/card/AnimalCard';
import { MINI_RATIO, SET_STYLE } from '@/components/card/cardStyle';
import { Chip } from '@/components/Chip';
import { ProgressBar } from '@/components/ProgressBar';
import { RoundButton } from '@/components/RoundButton';
import { Skeleton } from '@/components/Skeleton';
import { SpeciesTile } from '@/components/SpeciesTile';
import { TopicTile } from '@/components/learn/TopicTile';
import { topicsForHabitat, type Topic } from '@/learn';
import { useQuizPasses } from '@/useQuizPasses';
import { colors, font } from '@/theme';
import { useCatalog } from '@/useCatalog';

const PAD = 18;
const GAP = 14;

/** One habitat set: the cards you've collected, then every species with animals still to meet. */
export default function SetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.floor((width - PAD * 2 - GAP) / 2);
  const { catalog, loaded } = useCatalog();
  const set = catalog.sets.find((s) => s.id === id) ?? null;
  const st = set ? SET_STYLE[set.id] : null;
  const collected = set?.cards.filter((c) => c.owned) ?? [];
  const toFind = set ? speciesInSet(set).filter((s) => s.firstMissingId) : [];
  const [opening, setOpening] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const { passes } = useQuizPasses();
  const habitatTopics = set && set.id !== 'other' ? topicsForHabitat(topics, set.id) : [];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  useEffect(() => {
    getTopics().then(setTopics);
  }, []);

  // Open the keepsake for the first species you're still missing here.
  async function getKeepsake() {
    const missing = set?.cards.find((c) => !c.owned);
    if (!missing) return;
    setOpening(true);
    try {
      const product = await getProductForSpecies(missing.animal.species_id);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  if (loaded && !set) {
    return (
      <View style={[styles.fill, styles.empty, { paddingTop: insets.top + 60 }]}>
        <Text style={styles.emptyText}>This set doesn't exist.</Text>
        <Button label="Back to your cards" variant="secondary" onPress={back} />
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          {set && set.id !== 'other' ? <Image source={SCENES[set.id]} style={fillArt} resizeMode="cover" /> : null}
          <View style={[StyleSheet.absoluteFill, styles.shade]} />
          <RoundButton
            icon="back"
            accessibilityLabel="Back"
            onPress={back}
            style={{ position: 'absolute', left: 18, top: insets.top + 10, zIndex: 2 }}
          />
          <Text style={styles.title}>{st ? `${st.label} set` : ' '}</Text>
          {set ? (
            <>
              <View style={styles.countPill}>
                <Text style={styles.countText}>
                  {set.owned} of {set.total} collected
                </Text>
              </View>
              <View style={styles.barWrap}>
                <ProgressBar value={set.total ? set.owned / set.total : 0} color={st!.main} track={colors.card} height={14} />
              </View>
            </>
          ) : null}
        </View>

        {!loaded ? (
          <View style={[styles.grid, { marginTop: 22 }]}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} width={cardW} height={cardW * MINI_RATIO} round={22} />
            ))}
          </View>
        ) : null}

        {st && habitatTopics.length > 0 ? (
          <>
            <Text style={styles.h2}>Learn about the {st.label.toLowerCase()}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topicRow}>
              {habitatTopics.map((t) => (
                <TopicTile key={t.id} topic={t} passed={passes.topics.has(t.id)} width={150} onPress={() => router.push(`/topic/${t.id}`)} />
              ))}
            </ScrollView>
          </>
        ) : null}

        {collected.length > 0 ? (
          <>
            <Text style={styles.h2}>Collected</Text>
            <View style={styles.grid}>
              {collected.map((entry) => (
                <AnimalCard
                  key={entry.animal.id}
                  entry={entry}
                  size="mini"
                  detail="species"
                  width={cardW}
                  expert={passes.species.has(entry.animal.species_id)}
                  onPress={() => router.push(`/card/${entry.animal.id}`)}
                />
              ))}
            </View>
          </>
        ) : null}

        {st && toFind.length > 0 ? (
          <>
            <Text style={styles.h2}>Still to find</Text>
            <View style={styles.grid}>
              {toFind.map((s) => (
                <SpeciesTile
                  key={s.speciesId}
                  species={s}
                  set={st}
                  width={cardW}
                  expert={passes.species.has(s.speciesId)}
                  onPress={() => router.push(`/species/${s.speciesId}`)}
                />
              ))}
            </View>
          </>
        ) : null}

        {set && !set.complete ? (
          <View style={styles.foot}>
            <Button label="Get a keepsake to unlock more" loading={opening} onPress={getKeepsake} />
          </View>
        ) : set?.complete ? (
          <View style={[styles.foot, { alignItems: 'center' }]}>
            <Chip icon="starFill" label={`${st!.label} set complete`} tone="gold" />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topicRow: { gap: 12, paddingHorizontal: PAD, paddingBottom: 4 },
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { alignItems: 'center', paddingBottom: 22, gap: 10, overflow: 'hidden', backgroundColor: colors.night3 },
  shade: { backgroundColor: 'rgba(10,31,51,0.18)' },
  title: {
    fontFamily: font.display,
    fontSize: 40,
    color: colors.onDark,
    marginTop: 46,
    textShadowColor: 'rgba(10,31,51,0.45)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 2 },
  },
  countPill: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 18, height: 36, justifyContent: 'center' },
  countText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  barWrap: { width: '62%', padding: 3, borderRadius: 999, backgroundColor: colors.card },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD },
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  foot: { paddingHorizontal: PAD, marginTop: 28 },
  empty: { alignItems: 'center', gap: 16, paddingHorizontal: 32 },
  emptyText: { fontFamily: font.display, fontSize: 22, color: colors.ink },
});
