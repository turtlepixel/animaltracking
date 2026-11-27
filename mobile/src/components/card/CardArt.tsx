import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { CardEntry } from '@/cardCatalog';
import { FadeImage } from '@/components/FadeImage';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { SCENES } from '@/components/art/assets';
import { glyphKeyFor } from '@/speciesGlyph';
import { colors } from '@/theme';

/**
 * The card's art, filling its parent: the species painting, or until there is one the
 * habitat painting with the species silhouette on top.
 */
export function CardArt({ entry, glyphSize }: { entry: CardEntry; glyphSize: number }) {
  const [failed, setFailed] = useState(false);
  const species = entry.animal.species;
  if (entry.art && !failed) {
    return (
      <View style={styles.box}>
        <FadeImage source={{ uri: entry.art }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      {entry.set !== 'other' ? <Image source={SCENES[entry.set]} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      <View style={[StyleSheet.absoluteFill, styles.dim]} />
      <View style={styles.center}>
        <SpeciesGlyph
          glyph={glyphKeyFor(species?.common_name ?? '', species?.category ?? 'land')}
          size={glyphSize}
          color={colors.onDark}
          bg={colors.night3}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', backgroundColor: colors.night3 },
  dim: { backgroundColor: 'rgba(10,31,51,0.28)' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
