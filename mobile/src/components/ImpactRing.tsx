import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { biomeLabel } from '@/biomes';
import type { BiomeProgress } from '@/impact';
import { biome as biomeColor, colors, font } from '@/theme';

const SIZE = 280;
const C = SIZE / 2;
const R = 100; // ring centreline
const STROKE = 22;
const SPAN = 84; // degrees per biome, leaving 6° gaps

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

/** Four biome arcs filling with each biome's level progress, around an Impact button. */
export function ImpactRing({ progress, onPressCenter }: { progress: BiomeProgress[]; onPressCenter(): void }) {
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
          return (
            <React.Fragment key={p.biome}>
              <Path d={arc(R, a0, a0 + SPAN)} stroke={colors.onDarkFaint} strokeOpacity={0.25} strokeWidth={STROKE} strokeLinecap="round" fill="none" />
              {frac > 0 ? (
                <Path d={arc(R, a0, a0 + SPAN * frac)} stroke={biomeColor[p.biome]} strokeWidth={STROKE} strokeLinecap="round" fill="none" />
              ) : null}
              <SvgText fill={colors.onDark} fontSize={13} fontFamily={font.extrabold} letterSpacing={1}>
                <TextPath href={`#label-${p.biome}`} startOffset="50%" textAnchor="middle">
                  {biomeLabel(p.biome).toUpperCase()}
                </TextPath>
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
      <Pressable style={styles.center} onPress={onPressCenter} accessibilityRole="button" accessibilityLabel="Show biome progress">
        <Text style={styles.centerText}>Impact</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  center: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.night2,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: { fontFamily: font.black, fontSize: 20, color: colors.gold },
});
