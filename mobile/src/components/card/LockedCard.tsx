import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatCardNo, type CardEntry } from '@/cardCatalog';
import { Icon } from '@/components/Icon';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { colors, font } from '@/theme';
import { CARD_RATIO, SET_STYLE } from './cardStyle';

/**
 * A card you haven't collected yet, on the card screen: a dashed slot in the
 * habitat's pale tint with the species silhouette, a lock, the species and the
 * card number. Which animal it is stays a surprise.
 */
export function LockedCard({ entry, width }: { entry: CardEntry; width: number }) {
  const s = width / 300;
  const species = entry.animal.species;
  const set = SET_STYLE[entry.set];
  return (
    <View
      style={[
        styles.slot,
        {
          width,
          height: width * CARD_RATIO,
          borderRadius: 22 * s,
          borderColor: `${set.main}88`,
          backgroundColor: set.tint,
          paddingBottom: 24 * s,
          paddingHorizontal: 16 * s,
        },
      ]}
    >
      <View style={styles.glyph}>
        <SpeciesGlyph glyph={glyphKeyFor(species?.common_name ?? '', species?.category ?? 'land')} size={190 * s} color={colors.card} bg={set.tint} />
      </View>
      <View style={[styles.lock, { width: 46 * s, height: 46 * s, borderRadius: 23 * s, marginBottom: 8 * s }]}>
        <Icon name="lock" size={24 * s} color={colors.ink} />
      </View>
      <Text style={[styles.species, { fontSize: 24 * s }]} numberOfLines={2}>
        {species?.common_name ?? 'A wild animal'}
      </Text>
      <Text style={[styles.no, { fontSize: 14 * s }]}>
        {set.label} · {formatCardNo(entry.no, entry.total)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { borderStyle: 'dashed', borderWidth: 3, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  glyph: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingBottom: '22%' },
  lock: { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  species: { fontFamily: font.display, color: colors.ink, textAlign: 'center' },
  no: { fontFamily: font.extrabold, color: colors.inkSoft, marginTop: 4 },
});
