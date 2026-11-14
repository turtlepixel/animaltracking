import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { BiomeId } from '@/biomes';
import { colors } from '@/theme';
import { BADGES } from './assets';

// Relic badge art: the painted habitat badge plus tier stars.

const GREY = '#B8C1CF';
const GREY_DEEP = '#8D99AB';

function star(cx: number, cy: number, r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    d += `${i === 0 ? 'M' : 'L'}${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`;
  }
  return d + 'Z';
}

/** The habitat badge (greyed until earned) with one to three stars for the tier. */
export function Medallion({ biome, tier = 0, earned, size }: { biome: BiomeId; tier?: number; earned: boolean; size: number }) {
  const stars = Math.max(0, Math.min(3, tier));
  return (
    <View style={{ width: size, height: size }}>
      <Image source={earned ? BADGES[biome].earned : BADGES[biome].locked} style={{ width: size, height: size }} resizeMode="contain" />
      {stars > 0 ? (
        <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          {Array.from({ length: stars }, (_, i) => (
            <Path key={i} d={star(50 + (i - (stars - 1) / 2) * 13, 92, 6.5)} fill={earned ? colors.gold : GREY} stroke={earned ? colors.goldDeep : GREY_DEEP} strokeWidth={1} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/** Tier from a relic rule id: beginner/tracker-1 → 1, explorer/tracker-2 → 2, master/tracker-3 → 3. */
export function relicTier(ruleId: string): number {
  if (/-(beginner|tracker-1)$/.test(ruleId)) return 1;
  if (/-(explorer|tracker-2)$/.test(ruleId)) return 2;
  if (/-(master|tracker-3)$/.test(ruleId)) return 3;
  return 0;
}
