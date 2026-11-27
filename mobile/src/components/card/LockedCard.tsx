import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatCardNo, type CardEntry } from '@/cardCatalog';
import { Icon } from '@/components/Icon';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { colors, font } from '@/theme';
import type { CardSize } from './CardFront';
import { CARD_RATIO, MINI_RATIO, SET_STYLE } from './cardStyle';

/**
 * A card you haven't collected yet: a dashed slot in the habitat's pale tint
 * with the species silhouette, a lock, "???" and its number. The full size
 * (card screen) also names the species, so you know what to look for.
 */
export function LockedCard({ entry, width, size }: { entry: CardEntry; width: number; size: CardSize }) {
  const full = size === 'full';
  const s = width / (full ? 300 : 160);
  const species = entry.animal.species;
  const set = SET_STYLE[entry.set];
  const lockSize = (full ? 46 : 30) * s;
  return (
    <View
      style={[
        styles.slot,
        {
          width,
          height: width * (full ? CARD_RATIO : MINI_RATIO),
          borderRadius: 22 * s,
          borderWidth: full ? 3 : 2,
          borderColor: `${set.main}88`,
          backgroundColor: set.tint,
          paddingBottom: (full ? 22 : 10) * s,
        },
      ]}
    >
      <View style={styles.glyph}>
        <SpeciesGlyph
          glyph={glyphKeyFor(species?.common_name ?? '', species?.category ?? 'land')}
          size={(full ? 190 : 92) * s}
          color={colors.card}
          bg={set.tint}
        />
      </View>
      <View style={[styles.lock, { width: lockSize, height: lockSize, borderRadius: lockSize / 2 }]}>
        <Icon name="lock" size={lockSize * 0.52} color={colors.ink} />
      </View>
      <Text style={[styles.q, { fontSize: (full ? 34 : 20) * s }]}>???</Text>
      {full ? <Text style={[styles.species, { fontSize: 17 * s }]}>{species?.common_name ?? 'A wild animal'}</Text> : null}
      <Text style={[styles.no, { fontSize: (full ? 14 : 12) * s }]}>
        {full ? `${set.label} · ${formatCardNo(entry.no, entry.total)}` : formatCardNo(entry.no, entry.total)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { borderStyle: 'dashed', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  glyph: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingBottom: '22%' },
  lock: { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  q: { fontFamily: font.display, color: colors.ink },
  species: { fontFamily: font.display, color: colors.inkSoft, marginTop: 2 },
  no: { fontFamily: font.extrabold, color: colors.inkSoft },
});
