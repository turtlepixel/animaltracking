import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { biomeLabel } from '@/biomes';
import type { BiomeProgress } from '@/impact';
import { biome as biomeColor, colors, font } from '@/theme';

const SIZE = 280;
const C = SIZE / 2;
const R = 100; // ring centreline
const STROKE = 22;
const SPAN = 84; // degrees per biome, leaving 6° gaps
const ARC_LEN = (R * SPAN * Math.PI) / 180;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

function polar(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

/** Arc from a0 to a1 (degrees clockwise from 3 o'clock); reversed draws a1 → a0. */
function arc(r: number, a0: number, a1: number, reversed = false): string {
  const [x0, y0] = polar(r, reversed ? a1 : a0);
  const [x1, y1] = polar(r, reversed ? a0 : a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} ${reversed ? 0 : 1} ${x1} ${y1}`;
}

/** Filled ring segment between radii r0 and r1, from a0 to a1 degrees. */
function wedge(r0: number, r1: number, a0: number, a1: number): string {
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  return `M ${x0} ${y0} A ${r1} ${r1} 0 0 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 0 0 ${x3} ${y3} Z`;
}

/**
 * Four biome arcs filling with each biome's level progress, around an Impact
 * button. Changing `play` replays the intro: the tracks draw in one after
 * another, the progress fills follow, labels fade in, and the button pops in
 * and keeps a soft glow. Tapping the button blooms the four biome colours
 * outward before calling onPressCenter.
 */
export function ImpactRing({ progress, onPressCenter, play = 0 }: { progress: BiomeProgress[]; onPressCenter(): void; play?: number }) {
  const tracks = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;
  const fills = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;
  const labels = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const bloom = useRef(new Animated.Value(0)).current;

  // Intro, replayed whenever `play` changes (each time the tab is focused).
  useEffect(() => {
    [...tracks, ...fills, labels, pop].forEach((v) => v.setValue(0));
    const intro = Animated.parallel([
      Animated.stagger(
        160,
        tracks.map((v) => Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false })),
      ),
      Animated.sequence([
        Animated.delay(520),
        Animated.stagger(
          160,
          fills.map((v) => Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false })),
        ),
      ]),
      Animated.timing(labels, { toValue: 1, duration: 600, delay: 300, useNativeDriver: false }),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
    ]);
    intro.start();
    return () => intro.stop();
  }, [play, tracks, fills, labels, pop]);

  // A slow pulse around the button, always on.
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(glow, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [glow]);

  function onPress() {
    bloom.setValue(0);
    Animated.sequence([
      Animated.timing(bloom, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.delay(260),
      Animated.timing(bloom, { toValue: 2, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
    setTimeout(onPressCenter, 650);
  }

  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          {progress.map((p, i) => {
            const a0 = -90 + i * 90 + 3;
            // Lower-half labels run counter-clockwise so they read upright; they
            // sit on a wider circle because their letters grow inward.
            const mid = a0 + SPAN / 2;
            const lower = mid > 0 && mid < 180;
            return <Path key={p.biome} id={`label-${p.biome}`} d={arc(lower ? R + 32 : R + 18, a0, a0 + SPAN, lower)} />;
          })}
        </Defs>
        {progress.map((p, i) => {
          const a0 = -90 + i * 90 + 3;
          const frac = Math.max(0, Math.min(1, (p.level - 1 + p.nextLevelProgress) / 5));
          const fillLen = ARC_LEN * frac;
          return (
            <React.Fragment key={p.biome}>
              <AnimatedPath
                d={arc(R, a0, a0 + SPAN)}
                stroke={colors.onDarkFaint}
                strokeOpacity={0.25}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={[ARC_LEN, ARC_LEN]}
                strokeDashoffset={tracks[i].interpolate({ inputRange: [0, 1], outputRange: [ARC_LEN, 0] })}
              />
              {frac > 0 ? (
                <AnimatedPath
                  d={arc(R, a0, a0 + SPAN * frac)}
                  stroke={biomeColor[p.biome]}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={[fillLen, fillLen]}
                  strokeDashoffset={fills[i].interpolate({ inputRange: [0, 1], outputRange: [fillLen, 0] })}
                />
              ) : null}
              <AnimatedG opacity={labels}>
                <SvgText fill={colors.onDark} fontSize={13} fontFamily={font.extrabold} letterSpacing={1}>
                  <TextPath href={`#label-${p.biome}`} startOffset="50%" textAnchor="middle">
                    {biomeLabel(p.biome).toUpperCase()}
                  </TextPath>
                </SvgText>
              </AnimatedG>
            </React.Fragment>
          );
        })}
      </Svg>

      {/* Bloom: the four biome colours burst out from the button on tap. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bloom,
          {
            opacity: bloom.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [{ scale: bloom.interpolate({ inputRange: [0, 1, 2], outputRange: [0.4, 1, 1.15] }) }],
          },
        ]}
      >
        <Svg width={SIZE} height={SIZE}>
          {progress.map((p, i) => (
            <Path key={p.biome} d={wedge(62, 88, -90 + i * 90 + 4, -90 + (i + 1) * 90 - 4)} fill={biomeColor[p.biome]} opacity={0.9} />
          ))}
        </Svg>
      </Animated.View>

      {/* Soft glow pulsing out from the button. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
            transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
          },
        ]}
      />

      <Animated.View style={[styles.centerWrap, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}>
        <Pressable style={styles.center} onPress={onPress} accessibilityRole="button" accessibilityLabel="Show biome progress">
          <Text style={styles.centerText}>Impact</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  bloom: { position: 'absolute', width: SIZE, height: SIZE },
  glow: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: colors.gold },
  centerWrap: { position: 'absolute' },
  center: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.night2,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: { fontFamily: font.display, fontSize: 22, color: colors.gold },
});
