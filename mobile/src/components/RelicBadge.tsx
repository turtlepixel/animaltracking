import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RelicProgress } from '@/impact';
import { usePrefs } from '@/prefs';
import { Medallion, relicTier } from '@/components/art/Medallion';
import { colors, font, habitat, line } from '@/theme';
import { formatDistance, type Units } from '@/units';

/** "x of y" for a relic, in the user's units for distance relics. */
export function relicCount(p: RelicProgress, units: Units): string {
  if (p.rule.kind === 'km') return `${formatDistance(p.current, units)} of ${formatDistance(p.rule.target, units)}`;
  return `${Math.min(p.current, p.rule.target)} of ${p.rule.target}`;
}

/** The same on a narrow tile: "8,192 / 10,000 km". */
function shortCount(p: RelicProgress, units: Units): string {
  if (p.rule.kind !== 'km') return relicCount(p, units);
  return `${formatDistance(p.current, units).replace(/\D+$/, '')} / ${formatDistance(p.rule.target, units)}`;
}

export function relicDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** One relic tile on a habitat page: medallion, title, and the date earned or progress so far. */
export function RelicBadge({ progress, width, onPress }: { progress: RelicProgress; width: number; onPress(): void }) {
  const { units } = usePrefs();
  const { rule, earned, earnedAt } = progress;
  const t = habitat[rule.biome];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${rule.title}, ${earned ? 'earned' : relicCount(progress, units)}`}
      style={{ width }}
    >
      {({ pressed }) => (
        <View style={[styles.edge, { backgroundColor: earned ? t.main : line, paddingTop: pressed ? 2 : 0, paddingBottom: pressed ? 1 : 3 }]}>
          <View style={[styles.tile, earned && { backgroundColor: t.tint, borderColor: t.main }]}>
            <Medallion biome={rule.biome} tier={relicTier(rule.id)} earned={earned} size={Math.min(64, width - 24)} />
            <Text style={[styles.title, earned && { color: t.ink }]} numberOfLines={2}>
              {rule.title}
            </Text>
            <Text style={styles.sub} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {earned && earnedAt ? relicDate(earnedAt) : earned ? 'Earned' : shortCount(progress, units)}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 20 },
  tile: { borderRadius: 20, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4 },
  // Two lines are reserved so tiles in a row stay the same height.
  title: { fontFamily: font.title, fontSize: 13.5, lineHeight: 17, minHeight: 34, color: colors.ink, textAlign: 'center', marginTop: 6 },
  sub: { fontFamily: font.bold, fontSize: 12, color: colors.inkSoft, textAlign: 'center', marginTop: 2 },
});
