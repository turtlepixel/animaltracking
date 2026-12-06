import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { biomeLabel } from '@/biomes';
import { BADGES } from '@/components/art/assets';
import { ProgressBar } from '@/components/ProgressBar';
import type { BiomeProgress } from '@/impact';
import { colors, edge, font, habitat, line } from '@/theme';

const MAX_LEVEL = 6;

/**
 * One habitat's badge, like a gym badge: greyed until you earn its first relic,
 * then in colour with its level and progress to the next one.
 */
export function HabitatBadge({ progress, onPress }: { progress: BiomeProgress; onPress: () => void }) {
  const earned = progress.level > 1;
  const t = habitat[progress.biome];
  const label = biomeLabel(progress.biome);
  const max = progress.level >= MAX_LEVEL;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} badge, level ${progress.level} of ${MAX_LEVEL}`}
      style={styles.slot}
    >
      {({ pressed }) => (
        <View style={[styles.edge, { paddingTop: pressed ? edge.pressed : 0, paddingBottom: pressed ? edge.pressed : edge.width }]}>
          <View style={[styles.face, earned && { backgroundColor: t.tint, borderColor: t.main }]}>
            <Image source={earned ? BADGES[progress.biome].earned : BADGES[progress.biome].locked} style={styles.badge} resizeMode="contain" />
            <Text style={[styles.name, earned && { color: t.ink }]}>{label}</Text>
            <Text style={styles.level}>{earned ? `Level ${progress.level}${max ? ' · max' : ''}` : 'Not earned yet'}</Text>
            <ProgressBar value={max ? 1 : progress.nextLevelProgress} color={earned ? t.main : colors.faint} track={earned ? colors.card : colors.sandDim} height={8} style={{ marginTop: 8 }} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { width: '47%', flexGrow: 1 },
  edge: { borderRadius: 22, backgroundColor: line },
  face: { borderRadius: 22, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 12, alignItems: 'center' },
  badge: { width: 92, height: 92 },
  name: { fontFamily: font.display, fontSize: 18, color: colors.inkSoft, marginTop: 4 },
  level: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft },
});
