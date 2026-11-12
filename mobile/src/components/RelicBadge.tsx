import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { RelicProgress } from '@/impact';
import { usePrefs } from '@/prefs';
import { Medallion, relicTier } from '@/components/art/Medallion';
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

/** One relic in the Achievements grid: glyph, title, and progress or date earned. */
export function RelicBadge({ progress, tint, onPress }: { progress: RelicProgress; tint: string; onPress(): void }) {
  const { units } = usePrefs();
  const { rule, earned, earnedAt } = progress;
  return (
    <Pressable style={styles.badge} onPress={onPress} accessibilityRole="button" accessibilityLabel={rule.title}>
      <Medallion biome={rule.biome} tier={relicTier(rule.id)} earned={earned} size={76} />
      <Text style={styles.title} numberOfLines={2}>
        {rule.title}
      </Text>
      <Text style={styles.sub}>{earned && earnedAt ? relicDate(earnedAt) : earned ? 'Earned' : relicCount(progress, units)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: { width: 92, alignItems: 'center' },
  title: { fontFamily: font.black, fontSize: 12, color: colors.ink, textAlign: 'center', marginTop: 6 },
  sub: { fontFamily: font.bold, fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 2 },
});
