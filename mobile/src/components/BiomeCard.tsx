import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { biomeLabel } from '@/biomes';
import type { BiomeProgress } from '@/impact';
import { BADGES, SCENES } from '@/components/art/assets';
import { biomeDeep, colors, font, radius } from '@/theme';

const MAX_LEVEL = 6;

/**
 * One biome's level, species and relic counts, and progress to the next level.
 * All text sits in a left column on the deep biome tint; the habitat badge
 * fills the right side, and the painted scene is only a faint texture, so
 * nothing light ever sits behind text.
 */
export function BiomeCard({ progress, onPress }: { progress: BiomeProgress; onPress(): void }) {
  const earned = progress.level > 1;
  return (
    <Pressable style={[styles.card, { backgroundColor: biomeDeep[progress.biome] }]} onPress={onPress} accessibilityRole="button">
      <Image source={SCENES[progress.biome]} style={styles.texture} resizeMode="cover" blurRadius={2} />
      <View style={[styles.shade, { backgroundColor: biomeDeep[progress.biome] }]} />
      <Image
        source={earned ? BADGES[progress.biome].earned : BADGES[progress.biome].locked}
        style={styles.badge}
        resizeMode="contain"
      />
      <View style={styles.body}>
        <Text style={styles.biome}>{biomeLabel(progress.biome)}</Text>
        <View style={styles.levels}>
          <Text style={styles.lvl}>Lvl {progress.level}</Text>
          {progress.level < MAX_LEVEL ? <Text style={styles.lvlNext}>Lvl {progress.level + 1}</Text> : <Text style={styles.lvlNext}>Max</Text>}
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(progress.nextLevelProgress * 100)}%` }]} />
        </View>
        <Text style={styles.stat}>
          Species {progress.speciesCollected} of {progress.speciesTotal}  ·  Relics {progress.relicsEarned} of 6
        </Text>
      </View>
    </Pressable>
  );
}

const BADGE = 132;

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', minHeight: 132, justifyContent: 'center' },
  texture: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', opacity: 0.35 },
  shade: { ...StyleSheet.absoluteFillObject, opacity: 0.72 },
  badge: { position: 'absolute', right: -26, top: '50%', marginTop: -BADGE / 2, width: BADGE, height: BADGE },
  body: { paddingVertical: 18, paddingLeft: 18, paddingRight: BADGE - 16, gap: 8 },
  biome: { fontFamily: font.display, fontSize: 24, color: colors.onDark },
  levels: { flexDirection: 'row', justifyContent: 'space-between' },
  lvl: { fontFamily: font.extrabold, fontSize: 13, color: colors.onDark },
  lvlNext: { fontFamily: font.extrabold, fontSize: 13, color: colors.onDarkSoft },
  track: { height: 10, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: colors.gold },
  stat: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDarkSoft },
});
