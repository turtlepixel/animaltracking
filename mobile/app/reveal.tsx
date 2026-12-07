import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { claimAnimal, devSimulateScan, getCatalogAnimals, getMyAnimals, getSpeciesPaintings } from '@/api';
import { buildCatalog, type CardEntry } from '@/cardCatalog';
import { Button } from '@/components/Button';
import { CardFront } from '@/components/card/CardFront';
import { CARD_RATIO } from '@/components/card/cardStyle';
import { RoundButton } from '@/components/RoundButton';
import { Confetti } from '@/components/Confetti';
import { FullScreenError } from '@/components/FullScreenError';
import { RarityBadge } from '@/components/RarityBadge';
import { FadeImage } from '@/components/FadeImage';
import { CARD_BACK, fillArt, REVEAL_RING } from '@/components/art/assets';
import { LogoMark } from '@/components/art/LogoMark';
import { haptic } from '@/haptics';
import { markOnboarded } from '@/onboarding';
import { colors, font } from '@/theme';
import type { RevealResult } from '@/types';

type Stage = 'idle' | 'charging' | 'flipping' | 'revealed';

const STAGE = 360;
const CARD_W = 230;
const CARD_H = Math.round(CARD_W * CARD_RATIO);

// Rarer animals get a warmer, bigger celebration.
const BURST = {
  common: { rays: colors.primary, confetti: 36, spread: 1.4 },
  rare: { rays: colors.gold, confetti: 56, spread: 1.8 },
  legendary: { rays: colors.gold, confetti: 80, spread: 2.2 },
} as const;

/**
 * Scan → reveal, staged for anticipation:
 *   idle      the face-down card floats in front of a slowly turning ring and
 *             faint sun rays; "Tap to reveal" breathes.
 *   charging  on tap the card shudders harder and harder, squashes down and the
 *             rays brighten and speed up (with haptic ticks).
 *   flipping  it springs up and flips; a flash of light hides the swap.
 *   revealed  the card lands face up as your real trading card, sun rays
 *             burst, confetti flies (more for rarer animals), the name rises
 *             in, and a button adds it to your collection.
 * The claim starts on mount, then the card's details load, so the flip rarely
 * waits; if it does, the card keeps charging with a spinner until it lands.
 */
export default function Reveal() {
  const { code, dev } = useLocalSearchParams<{ code?: string; dev?: string }>();
  const isDev = dev === '1';
  const insets = useSafeAreaInsets();
  const [result, setResult] = useState<RevealResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [charged, setCharged] = useState(false);
  // The revealed animal as a trading card; null if it couldn't load (a simple face shows instead).
  const [entry, setEntry] = useState<CardEntry | null>(null);
  const [entryReady, setEntryReady] = useState(false);

  const float = useRef(new Animated.Value(0)).current;
  const ringSpin = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const power = useRef(new Animated.Value(0)).current; // ray intensity: 0 idle, 1 charged, 2 burst
  const flip = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const nameIn = useRef(new Animated.Value(0)).current;
  const ctaIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    (isDev ? devSimulateScan() : claimAnimal(String(code)))
      .then((r) => {
        // Collecting a card counts as being past the welcome screen.
        markOnboarded();
        if (cancelled) return;
        setResult(r);
        // Build its trading card (number, art, set) now that it's yours.
        Promise.all([getCatalogAnimals(), getMyAnimals(), getSpeciesPaintings().catch(() => new Map<string, string>())])
          .then(([animals, mine, paintings]) => !cancelled && setEntry(buildCatalog(animals, mine, paintings).byId.get(r.animal.id) ?? null))
          .catch(() => {})
          .finally(() => !cancelled && setEntryReady(true));
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Something went wrong.'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Leaving the reveal always lands in the collection: the history becomes
  // exactly [Cards tab] or [Cards tab, the new card], so Back never falls
  // through to the welcome screen or the scanner underneath.
  const navigation = useNavigation();
  function toCollection(cardId: string | null) {
    const routes: object[] = [{ name: '(tabs)', state: { index: 0, routes: [{ name: 'cards' }] } }];
    if (cardId) routes.push({ name: 'card/[id]', params: { id: cardId, fresh: '1' } });
    navigation.reset({ index: routes.length - 1, routes } as never);
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      toCollection(null);
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Idle loops: the card floats, the ring turns, the prompt breathes.
  useEffect(() => {
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(float, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
      Animated.loop(Animated.timing(ringSpin, { toValue: 1, duration: 40000, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(
        Animated.sequence([
          Animated.timing(breathe, { toValue: 1, duration: 900, useNativeDriver: true }),
          Animated.timing(breathe, { toValue: 0, duration: 900, useNativeDriver: true }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [float, ringSpin, breathe]);

  // Charging: shudders that build, then a squash.
  function startCharge() {
    if (stage !== 'idle') return;
    setStage('charging');
    haptic('light');
    const wiggle = (amp: number, ms: number) =>
      Animated.sequence([
        Animated.timing(shake, { toValue: amp, duration: ms, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -amp, duration: ms * 2, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: ms, useNativeDriver: true }),
      ]);
    [180, 420, 620].forEach((t, i) => setTimeout(() => haptic(i === 2 ? 'medium' : 'light'), t));
    Animated.parallel([
      Animated.sequence([wiggle(2, 45), wiggle(4, 40), wiggle(7, 35), wiggle(10, 30)]),
      Animated.timing(power, { toValue: 1, duration: 760, useNativeDriver: true }),
      Animated.sequence([Animated.delay(520), Animated.timing(squash, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true })]),
    ]).start(() => setCharged(true));
  }

  // Flip once charged AND the claim has landed, in either order.
  useEffect(() => {
    if (!charged || !result || !entryReady || stage !== 'charging') return;
    setStage('flipping');
    const rarity = result.animal.rarity;
    setTimeout(() => haptic('heavy'), 260);
    Animated.parallel([
      Animated.spring(squash, { toValue: 2, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.timing(flip, { toValue: 1, duration: 620, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(240),
        Animated.timing(flash, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.timing(flash, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    ]).start(() => {
      setStage('revealed');
      haptic(rarity === 'common' ? 'success' : 'celebrate');
      Animated.parallel([
        Animated.timing(power, { toValue: 2, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(squash, { toValue: 3, friction: 6, tension: 60, useNativeDriver: true }),
        Animated.timing(nameIn, { toValue: 1, duration: 560, delay: 200, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.timing(ctaIn, { toValue: 1, duration: 420, delay: 900, useNativeDriver: true }),
      ]).start();
    });
  }, [charged, result, entryReady, stage, squash, flip, flash, power, nameIn, ctaIn]);

  if (error) {
    return (
      <FullScreenError
        title="That code didn't work"
        detail={error}
        okLabel="Try another code"
        onOk={() => router.replace('/claim')}
        secondary={{ label: 'Back to my cards', onPress: () => toCollection(null) }}
      />
    );
  }

  const rarity = result?.animal.rarity ?? 'common';
  const burst = BURST[rarity];

  // Faces swap at 90°: opacity flips at the midpoint so Android needn't rely on backfaceVisibility.
  const backStyle = {
    opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }),
    transform: [{ perspective: 900 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
  };
  const frontStyle = {
    opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [0, 0, 1, 1] }),
    transform: [{ perspective: 900 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }) }],
  };
  // squash: 0 rest → 1 pressed down → 2 sprung up big → 3 settled.
  const cardScale = squash.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [1, 0.9, 1.14, 1.04] });
  const cardMotion = {
    transform: [
      { translateY: stage === 'idle' ? float.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] }) : 0 },
      { rotate: shake.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
      { scale: cardScale },
    ],
  };
  const ringStyle = {
    transform: [
      { rotate: ringSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
      { scale: power.interpolate({ inputRange: [0, 1, 2], outputRange: [1, 0.94, 1.08] }) },
    ],
  };
  const raysStyle = {
    opacity: power.interpolate({ inputRange: [0, 1, 2], outputRange: [0.18, 0.45, 0.9] }),
    transform: [
      { rotate: ringSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-720deg'] }) },
      { scale: power.interpolate({ inputRange: [0, 1, 2], outputRange: [0.8, 0.95, 1.35] }) },
    ],
  };

  return (
    <View style={[styles.fill, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <RoundButton icon="close" accessibilityLabel="Close" onPress={() => toCollection(null)} style={{ position: 'absolute', top: insets.top + 10, left: 18, zIndex: 2 }} />
      <View style={styles.stage}>
        <Animated.View style={[styles.layer, raysStyle]} pointerEvents="none">
          <SunRays color={stage === 'revealed' ? burst.rays : colors.goldDeep} />
        </Animated.View>
        <Animated.Image source={REVEAL_RING} style={[styles.layer, ringStyle]} resizeMode="contain" />

        {stage === 'revealed' ? <Confetti count={burst.confetti} spread={burst.spread} duration={1600} /> : null}

        <Pressable onPress={startCharge} disabled={stage !== 'idle'} accessibilityRole="button" accessibilityLabel="Tap to reveal">
          <Animated.View style={[styles.card, cardMotion]}>
            <Animated.View style={[styles.face, styles.back, backStyle]}>
              <Image source={CARD_BACK} style={fillArt} resizeMode="cover" />
              <LogoMark size={70} />
              {stage === 'charging' && charged && !(result && entryReady) ? <ActivityIndicator color={colors.gold} style={styles.spinner} /> : null}
            </Animated.View>
            <Animated.View style={[styles.face, entry ? styles.frontCard : styles.front, frontStyle]}>
              {entry ? (
                <CardFront entry={entry} width={CARD_W} size="full" />
              ) : (
                <>
                  <View style={styles.photoWrap}>
                    {result?.animal.hero_image ? <FadeImage source={{ uri: result.animal.hero_image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
                  </View>
                  <View style={styles.frontBody}>
                    <RarityBadge rarity={result?.animal.rarity} />
                  </View>
                </>
              )}
            </Animated.View>
          </Animated.View>
        </Pressable>
      </View>

      <View style={styles.caption}>
        {stage === 'revealed' && result ? (
          <Animated.View
            style={{
              alignItems: 'center',
              opacity: nameIn,
              transform: [{ translateY: nameIn.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
            }}
          >
            <Text style={styles.kicker}>You're now tracking</Text>
            <Text style={styles.name}>{result.animal.name}</Text>
            {entry?.animal.species?.common_name ? <Text style={styles.species}>a real {entry.animal.species.common_name}</Text> : null}
          </Animated.View>
        ) : stage === 'idle' ? (
          <Animated.Text style={[styles.prompt, { opacity: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }]}>
            Tap to reveal
          </Animated.Text>
        ) : (
          <Text style={styles.kicker}>{stage === 'charging' ? 'Your animal is out there…' : ''}</Text>
        )}
      </View>

      <Animated.View style={[styles.cta, { opacity: ctaIn }]} pointerEvents={stage === 'revealed' ? 'auto' : 'none'}>
        {result ? <Button label="Add to your collection" onPress={() => toCollection(result.animal.id)} /> : null}
      </Animated.View>

      {/* Flash of light that hides the face swap mid-flip. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: flash }]} />
    </View>
  );
}

/** Sixteen soft rays from the centre. */
function SunRays({ color }: { color: string }) {
  const c = STAGE / 2;
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const w = Math.PI / 30;
    const r = c * 1.05;
    const p1 = [c + Math.cos(a - w) * r, c + Math.sin(a - w) * r];
    const p2 = [c + Math.cos(a + w) * r, c + Math.sin(a + w) * r];
    return `M${c} ${c} L${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]} Z`;
  }).join(' ');
  return (
    <Svg width={STAGE} height={STAGE}>
      <Path d={rays} fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  stage: { width: STAGE, height: STAGE, alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', width: STAGE, height: STAGE },
  card: { width: CARD_W, height: CARD_H },
  face: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  back: { backgroundColor: colors.night2, alignItems: 'center', justifyContent: 'center' },
  spinner: { position: 'absolute', bottom: 22 },
  front: { backgroundColor: colors.card },
  // The trading card draws its own border and frame.
  frontCard: { overflow: 'visible', backgroundColor: 'transparent' },
  photoWrap: { height: '62%', backgroundColor: colors.night3 },
  frontBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caption: { height: 112, marginTop: 18, alignItems: 'center', justifyContent: 'flex-start' },
  prompt: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  kicker: { fontFamily: font.title, fontSize: 18, color: colors.inkSoft },
  name: { fontFamily: font.display, fontSize: 38, color: colors.ink, marginTop: 2 },
  species: { fontFamily: font.title, fontSize: 17, color: colors.inkSoft },
  cta: { alignSelf: 'stretch', paddingHorizontal: 28, height: 56 },
  flash: { backgroundColor: '#FFFFFF' },
});
