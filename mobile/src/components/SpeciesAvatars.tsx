import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SetSpecies } from '@/cardCatalog';
import type { SetStyle } from '@/components/card/cardStyle';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { colors, font } from '@/theme';

const SIZE = 27;
const MAX = 5;

/** A species' picture filling its parent, or its silhouette when there's no picture. */
export function SpeciesPicture({ species, set, glyphSize }: { species: SetSpecies; set: SetStyle; glyphSize: number }) {
  return species.art ? (
    <FadeImage source={{ uri: species.art }} style={StyleSheet.absoluteFill} resizeMode="cover" />
  ) : (
    <SpeciesGlyph glyph={glyphKeyFor(species.name, species.category)} size={glyphSize} color={set.deep} bg={set.tint} />
  );
}

/**
 * Who lives in a habitat: one round picture per species. Everyone is shown, so
 * you never have to open a habitat to find out. The ones you've collected from
 * are in full colour with a ring and a tick.
 */
export function SpeciesAvatars({ species, set }: { species: SetSpecies[]; set: SetStyle }) {
  const rest = species.length - MAX;
  return (
    <View style={styles.row}>
      {species.slice(0, MAX).map((s) => {
        const met = s.owned > 0;
        return (
          <View key={s.speciesId} style={styles.slot}>
            <View style={[styles.circle, { backgroundColor: set.tint, borderColor: met ? set.main : 'transparent' }, !met && styles.faded]}>
              <SpeciesPicture species={s} set={set} glyphSize={SIZE * 0.72} />
            </View>
            {met ? (
              <View style={[styles.tick, { backgroundColor: set.deep }]}>
                <Icon name="check" size={8} color={colors.onDark} />
              </View>
            ) : null}
          </View>
        );
      })}
      {rest > 0 ? <Text style={styles.more}>+{rest}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  slot: { width: SIZE, height: SIZE },
  circle: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  faded: { opacity: 0.5 },
  tick: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: { fontFamily: font.extrabold, fontSize: 13, color: colors.inkSoft },
});
