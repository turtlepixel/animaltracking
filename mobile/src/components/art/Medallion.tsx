import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { BiomeId } from '@/biomes';
import { biome as biomeColor, colors } from '@/theme';

// Relic badge art: a scalloped medal with the biome's emblem and one to three
// stars for the tier. Unearned medals are drawn in muted tones.

const GREY = '#B8C1CF';
const GREY_DEEP = '#8D99AB';

/** Scalloped edge: `n` bumps around a circle. */
function scallop(cx: number, cy: number, r: number, n: number, bump: number): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) d += `M${x} ${y}`;
    else {
      const m = ((i - 0.5) / n) * Math.PI * 2;
      d += `Q${cx + Math.cos(m) * (r + bump)} ${cy + Math.sin(m) * (r + bump)} ${x} ${y}`;
    }
  }
  return d + 'Z';
}

function star(cx: number, cy: number, r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    d += `${i === 0 ? 'M' : 'L'}${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`;
  }
  return d + 'Z';
}

function Emblem({ biome, color }: { biome: BiomeId; color: string }) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (biome) {
    case 'ocean':
      return (
        <>
          <Path d="M30 46c5-6 10-6 15 0s10 6 15 0 10-6 10 0" {...stroke} />
          <Path d="M30 58c5-6 10-6 15 0s10 6 15 0 10-6 10 0" {...stroke} />
          <Path d="M50 38c-1-8 3-13 8-16-7 0-11-3-14-8 0 7 3 12 7 15-3 2-4 5-4 9z" fill={color} />
        </>
      );
    case 'savanna':
      return (
        <>
          <Circle cx={62} cy={36} r={8} fill={color} />
          <Path d="M42 64V44M28 42c4-7 9-9 14-9s10 2 14 9z" {...stroke} fill={color} />
          <Path d="M26 66h48" {...stroke} />
        </>
      );
    case 'forest':
      return <Path d="M50 22l14 18h-7l10 14H33l10-14h-7zM50 54v12" {...stroke} fill={color} />;
    default:
      return (
        <>
          <Path d="M28 44q9-12 18 0q9-12 18 0" {...stroke} />
          <Path d="M40 60q6-8 12 0q6-8 12 0" {...stroke} strokeWidth={3} />
        </>
      );
  }
}

/** `tier` 1–3 draws that many stars; 0 draws none (caretaker / plain). */
export function Medallion({ biome, tier = 0, earned, size }: { biome: BiomeId; tier?: number; earned: boolean; size: number }) {
  const rim = earned ? colors.gold : GREY;
  const rimDeep = earned ? colors.goldDeep : GREY_DEEP;
  const face = earned ? biomeColor[biome] : '#E9EDF3';
  const ink = earned ? colors.onDark : GREY_DEEP;
  const stars = Math.max(0, Math.min(3, tier));
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={scallop(50, 50, 43, 16, 7)} fill={rimDeep} />
      <Path d={scallop(50, 48, 43, 16, 7)} fill={rim} />
      <Circle cx={50} cy={48} r={35} fill={face} />
      <Circle cx={50} cy={48} r={35} fill="none" stroke={rimDeep} strokeWidth={2} />
      <Emblem biome={biome} color={ink} />
      {Array.from({ length: stars }, (_, i) => (
        <Path key={i} d={star(50 + (i - (stars - 1) / 2) * 13, 76, 6)} fill={rim} stroke={rimDeep} strokeWidth={0.8} />
      ))}
    </Svg>
  );
}

/** Tier from a relic rule id: beginner/tracker-1 → 1, explorer/tracker-2 → 2, master/tracker-3 → 3. */
export function relicTier(ruleId: string): number {
  if (/-(beginner|tracker-1)$/.test(ruleId)) return 1;
  if (/-(explorer|tracker-2)$/.test(ruleId)) return 2;
  if (/-(master|tracker-3)$/.test(ruleId)) return 3;
  return 0;
}
