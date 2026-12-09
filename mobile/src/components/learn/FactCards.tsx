import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeImage } from '@/components/FadeImage';
import { RoundButton } from '@/components/RoundButton';
import type { LearnCard } from '@/learn';
import { canSpeak, speak, stopSpeaking } from '@/speech';
import { colors, font } from '@/theme';
import type { Tone } from './tone';

const GAP = 12;

/** Swipeable fact cards, one idea each, with dots and a read-aloud button. */
export function FactCards({ cards, fallbackImage, tone }: { cards: LearnCard[]; fallbackImage: string | null; tone: Tone }) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const voice = canSpeak();

  // Never keep talking once the cards are gone, or once the child moves on to
  // another screen (stack screens stay mounted underneath the next one).
  useEffect(() => () => stopSpeaking(), []);
  useFocusEffect(
    useCallback(
      () => () => {
        stopSpeaking();
        setSpeaking(false);
      },
      [],
    ),
  );

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!width) return;
    const p = Math.round(e.nativeEvent.contentOffset.x / (width + GAP));
    if (p !== page) {
      setPage(p);
      stopSpeaking();
      setSpeaking(false);
    }
  }

  function toggleVoice(card: LearnCard) {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(`${card.title}. ${card.body}`, () => setSpeaking(false));
  }

  if (cards.length === 0) return null;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={width + GAP}
          decelerationRate="fast"
          disableIntervalMomentum
          onScroll={onScroll}
          scrollEventThrottle={32}
          contentContainerStyle={{ gap: GAP }}
        >
          {cards.map((c, i) => {
            const image = c.image ?? fallbackImage;
            return (
              <View key={c.id} style={[styles.edge, { width, backgroundColor: tone.main }]}>
                <View style={[styles.card, { borderColor: tone.main }]}>
                  {image ? (
                    <View style={[styles.picture, { backgroundColor: tone.tint }]}>
                      <FadeImage source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    </View>
                  ) : null}
                  <View style={styles.text}>
                    <View style={styles.head}>
                      <Text style={[styles.count, { color: tone.ink }]}>
                        Fact {i + 1} of {cards.length}
                      </Text>
                      {voice ? (
                        <RoundButton
                          icon="speaker"
                          size={40}
                          active={speaking && i === page}
                          accessibilityLabel={speaking && i === page ? 'Stop reading' : 'Read this fact aloud'}
                          onPress={() => toggleVoice(c)}
                        />
                      ) : null}
                    </View>
                    <Text style={styles.title}>{c.title}</Text>
                    <Text style={styles.body}>{c.body}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : null}
      {cards.length > 1 ? (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {cards.map((c, i) => (
            <View key={c.id} style={[styles.dot, i === page ? { width: 22, backgroundColor: tone.main } : { backgroundColor: colors.handle }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 26, paddingBottom: 4 },
  card: { flex: 1, borderRadius: 26, borderWidth: 2, backgroundColor: colors.card, overflow: 'hidden' },
  picture: { height: 150, overflow: 'hidden' },
  text: { padding: 16, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
  count: { fontFamily: font.extrabold, fontSize: 14 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, color: colors.ink },
  body: { fontFamily: font.semibold, fontSize: 17, lineHeight: 25, color: colors.inkSoft },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
