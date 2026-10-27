import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { BiomeId } from '@/biomes';
import type { RelicProgress } from '@/impact';
import { usePrefs } from '@/prefs';
import { colors, font } from '@/theme';
import { formatDistance, type Units } from '@/units';

/** "x of y" for a relic, in the user's units for distance relics. */
export function relicCount(p: RelicProgress, units: Units): string {
  if (p.rule.kind === 'km') return `${formatDistance(p.current, units)} of ${formatDistance(p.rule.target, units)}`;
  return `${Math.min(p.current, p.rule.target)} of ${p.rule.target}`;
}

export function relicDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Simple placeholder art per biome until illustrations exist. */
export function BiomeGlyph({ biome, size, color }: { biome: BiomeId; size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {biome === 'ocean' ? (
        <>
          <Path d="M4 16c4-4 8-4 12 0s8 4 12 0 6-3 8-1" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
          <Path d="M4 25c4-4 8-4 12 0s8 4 12 0 6-3 8-1" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
        </>
      ) : biome === 'savanna' ? (
        <>
          <Circle cx={27} cy={13} r={6} fill={color} />
          <Path d="M4 32h32M10 32c0-6 2-9 6-10M8 22h14" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
        </>
      ) : biome === 'forest' ? (
        <Path d="M20 4l10 13h-6l8 10H8l8-10h-6zM20 27v8" fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      ) : (
        <Path d="M4 20c6-6 11-6 16 0 5-6 10-6 16 0M10 28c4-3 7-3 10 0 3-3 6-3 10 0" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
      )}
    </Svg>
  );
}

/** One relic in the Achievements grid: glyph, title, and progress or date earned. */
export function RelicBadge({ progress, tint, onPress }: { progress: RelicProgress; tint: string; onPress(): void }) {
  const { units } = usePrefs();
  const { rule, earned, earnedAt } = progress;
  return (
    <Pressable style={styles.badge} onPress={onPress} accessibilityRole="button" accessibilityLabel={rule.title}>
      <View style={[styles.circle, { borderColor: tint }, earned && { backgroundColor: tint }]}>
        <BiomeGlyph biome={rule.biome} size={34} color={earned ? colors.onDark : tint} />
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {rule.title}
      </Text>
      <Text style={styles.sub}>{earned && earnedAt ? relicDate(earnedAt) : earned ? 'Earned' : relicCount(progress, units)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: { width: 92, alignItems: 'center' },
  circle: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  title: { fontFamily: font.black, fontSize: 12, color: colors.ink, textAlign: 'center', marginTop: 6 },
  sub: { fontFamily: font.bold, fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 2 },
});
