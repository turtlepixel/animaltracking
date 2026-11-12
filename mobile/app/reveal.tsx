import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { claimAnimal, devSimulateScan } from '@/api';
import { FullScreenError } from '@/components/FullScreenError';
import { RarityBadge } from '@/components/RarityBadge';
import { FadeImage } from '@/components/FadeImage';
import { colors, font } from '@/theme';
import type { RevealResult } from '@/types';

type Face = 'facedown' | 'flipping' | 'revealed';

const FLIP_MS = 600;
const HANDOFF_MS = 2000;
const MEDALLION = 300;

/**
 * Scan → reveal. The claim starts on mount while the card is still face down,
 * so the flip usually waits on nothing; a tap before the claim lands shows a
 * spinner on the card until it does. Then the card flips, the name fades in,
 * and we hand off to the tracking screen.
 */
export default function Reveal() {
  const { code, dev } = useLocalSearchParams<{ code?: string; dev?: string }>();
  const isDev = dev === '1';
  const [result, setResult] = useState<RevealResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [face, setFace] = useState<Face>('facedown');
  const [tapped, setTapped] = useState(false);

  const flip = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    (isDev ? devSimulateScan() : claimAnimal(String(code)))
      .then((r) => !cancelled && setResult(r))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Something went wrong.'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Flip once the user has tapped AND the claim has landed, in either order.
  useEffect(() => {
    if (!tapped || !result || face !== 'facedown') return;
    setFace('flipping');
    Animated.timing(flip, { toValue: 1, duration: FLIP_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => {
      setFace('revealed');
      Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
    });
  }, [tapped, result, face, flip, fade]);

  useEffect(() => {
    if (face !== 'revealed' || !result) return;
    const t = setTimeout(() => router.replace(`/journey/${result.animal.id}`), HANDOFF_MS);
    return () => clearTimeout(t);
  }, [face, result]);

  if (error) {
    return <FullScreenError title="That code didn't work" detail={error} onOk={() => router.replace('/claim')} />;
  }

  // Faces swap at 90°: opacity flips at the midpoint so Android needn't rely on backfaceVisibility.
  const backStyle = {
    opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }),
    transform: [{ perspective: 900 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
  };
  const frontStyle = {
    opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [0, 0, 1, 1] }),
    transform: [{ perspective: 900 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }) }],
  };

  const waiting = tapped && !result;

  return (
    <View style={styles.fill}>
      <View style={styles.stage}>
        <Medallion />
        <Pressable onPress={() => setTapped(true)} disabled={face !== 'facedown'} accessibilityRole="button" accessibilityLabel="Tap to reveal">
          <View style={styles.card}>
            <Animated.View style={[styles.face, styles.back, backStyle]}>
              <View style={styles.mark}>
                <View style={styles.markDot} />
              </View>
              <Text style={styles.wordmark}>WANDERWILD</Text>
              {waiting ? <ActivityIndicator color={colors.sand} style={{ marginTop: 18 }} /> : null}
            </Animated.View>
            <Animated.View style={[styles.face, styles.front, frontStyle]}>
              <View style={styles.photoWrap}>
                {result?.animal.hero_image ? <FadeImage source={{ uri: result.animal.hero_image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
                <Svg style={styles.wave} width="100%" height={18} viewBox="0 0 180 18" preserveAspectRatio="none">
                  <Path d="M0 8 C 30 0, 60 0, 90 8 S 150 18, 180 6 L 180 18 L 0 18 Z" fill={colors.card} />
                </Svg>
              </View>
              <View style={styles.frontBody}>
                <RarityBadge rarity={result?.animal.rarity} />
              </View>
            </Animated.View>
          </View>
        </Pressable>
      </View>

      <View style={styles.caption}>
        {face === 'revealed' && result ? (
          <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
            <Text style={styles.kicker}>You're now tracking</Text>
            <Text style={styles.name}>{result.animal.name}</Text>
          </Animated.View>
        ) : face === 'facedown' ? (
          <Text style={styles.kicker}>Tap to reveal</Text>
        ) : null}
      </View>
    </View>
  );
}

/** Decorative ring behind the card: a solid band with an inner circle of dots. */
function Medallion() {
  const c = MEDALLION / 2;
  const dots = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return { x: c + Math.cos(a) * 118, y: c + Math.sin(a) * 118, r: i % 3 === 0 ? 5 : 3 };
  });
  return (
    <Svg width={MEDALLION} height={MEDALLION} style={StyleSheet.absoluteFill}>
      <Circle cx={c} cy={c} r={136} fill="none" stroke={colors.sandDim} strokeWidth={18} />
      {dots.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y} r={d.r} fill={colors.sandDim} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  stage: { width: MEDALLION, height: MEDALLION, alignItems: 'center', justifyContent: 'center' },
  card: { width: 180, height: 250 },
  face: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  back: { backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' },
  markDot: {
    width: 16,
    height: 16,
    borderBottomLeftRadius: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: colors.primary,
    transform: [{ rotate: '45deg' }],
  },
  wordmark: { fontFamily: font.black, fontSize: 15, letterSpacing: 3, color: colors.sand, marginTop: 12 },
  front: { backgroundColor: colors.card },
  photoWrap: { height: '60%', backgroundColor: colors.night3 },
  wave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
  frontBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caption: { height: 110, marginTop: 36, alignItems: 'center', justifyContent: 'flex-start' },
  kicker: { fontFamily: font.bold, fontSize: 18, color: colors.inkSoft },
  name: { fontFamily: font.display, fontSize: 30, color: colors.ink, marginTop: 4 },
});
