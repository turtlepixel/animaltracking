import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { biomeLabel } from '@/biomes';
import type { BiomeProgress } from '@/impact';
import { SCENES } from '@/components/art/assets';
import { biomeDeep, colors, font, radius } from '@/theme';

const MAX_LEVEL = 6;

/**
 * One biome's level, species and relic counts, and progress to the next level.
 * The painted scene sits on the right and fades into a deep tint on the left,
 * so the text always reads on a solid, dark colour whatever the artwork.
 */
export function BiomeCard({ progress, onPress }: { progress: BiomeProgress; onPress(): void }) {
  const deep = biomeDeep[progress.biome];
  return (
    <Pressable style={[styles.card, { backgroundColor: deep }]} onPress={onPress} accessibilityRole="button">
      <Image source={SCENES[progress.biome]} style={styles.art} resizeMode="cover" />
      <LinearGradient
        colors={[deep, deep, `${deep}00`]}
        locations={[0, 0.38, 0.85]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.top}>
        <Text style={styles.biome}>{biomeLabel(progress.biome)}</Text>
        {/* Chest glyph */}
        <Svg width={34} height={30} viewBox="0 0 34 30">
          <Path d="M3 12a6 6 0 016-6h16a6 6 0 016 6v2H3z" fill={colors.gold} />
          <Rect x={3} y={14} width={28} height={13} rx={2} fill={colors.goldDeep} />
          <Rect x={14} y={11} width={6} height={8} rx={1.5} fill={colors.onDark} />
        </Svg>
      </View>
      <View style={styles.levels}>
        <Text style={styles.lvl}>Lvl {progress.level}</Text>
        {progress.level < MAX_LEVEL ? <Text style={styles.lvl}>Lvl {progress.level + 1}</Text> : null}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress.nextLevelProgress * 100)}%` }]} />
      </View>
      <View style={styles.stats}>
        <Text style={styles.stat}>
          Species {progress.speciesCollected} of {progress.speciesTotal}
        </Text>
        <Text style={styles.stat}>Relics {progress.relicsEarned} of 6</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 18, gap: 10, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '68%' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  biome: { fontFamily: font.display, fontSize: 24, color: colors.onDark },
  levels: { flexDirection: 'row', justifyContent: 'space-between' },
  lvl: { fontFamily: font.extrabold, fontSize: 13, color: colors.onDark },
  track: { height: 10, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: colors.gold },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDark },
});
