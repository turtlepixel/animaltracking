import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatCardNo, type CardEntry } from '@/cardCatalog';
import { Icon } from '@/components/Icon';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { card, colors, font } from '@/theme';
import type { CardSize } from './CardFront';
import { CARD_RATIO, SET_STYLE } from './cardStyle';

/**
 * A card you haven't collected yet: a dashed slot with the species silhouette.
 * The full size (detail screen) also names the species, so you know what to look for.
 */
export function LockedCard({ entry, width, size }: { entry: CardEntry; width: number; size: CardSize }) {
  const full = size === 'full';
  const s = width / (full ? 280 : 160);
  const species = entry.animal.species;
  const set = SET_STYLE[entry.set];
  return (
    <View style={[styles.slot, { width, height: width * CARD_RATIO, borderRadius: (full ? 18 : 11) * s, borderWidth: full ? 2.5 : 2, gap: (full ? 10 : 5) * s }]}>
      <SpeciesGlyph
        glyph={glyphKeyFor(species?.common_name ?? '', species?.category ?? 'land')}
        size={(full ? 150 : 76) * s}
        color={card.lockedLine}
        bg={card.lockedBg}
      />
      <Text style={[styles.q, { fontSize: (full ? 30 : 20) * s }]}>???</Text>
      {full ? <Text style={[styles.species, { fontSize: 15 * s }]}>{species?.common_name ?? 'A wild animal'}</Text> : null}
      <View style={[styles.row, { gap: 5 * s }]}>
        <Icon name="lock" size={(full ? 14 : 11) * s} color={colors.faint} />
        <Text style={[styles.no, { fontSize: (full ? 12.5 : 10.5) * s }]}>
          {full ? `${set.label} · ${formatCardNo(entry.no, entry.total)}` : formatCardNo(entry.no, entry.total)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { borderStyle: 'dashed', borderColor: card.lockedLine, backgroundColor: card.lockedBg, alignItems: 'center', justifyContent: 'center' },
  q: { fontFamily: font.display, color: colors.faint },
  species: { fontFamily: font.extrabold, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center' },
  no: { fontFamily: font.extrabold, color: colors.faint },
});
