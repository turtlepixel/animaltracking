import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { getProductForSpecies } from '@/api';
import type { CardSet, SetSpecies } from '@/cardCatalog';
import { Button } from '@/components/Button';
import { SET_STYLE } from '@/components/card/cardStyle';
import { SpeciesPicture } from '@/components/SpeciesAvatars';
import { colors, font } from '@/theme';

/** "Next for your collection": the species that brings you closest to finishing a set, and its keepsake. */
export function NextCardCard({ set, species }: { set: CardSet; species: SetSpecies }) {
  const st = SET_STYLE[set.id];
  const [opening, setOpening] = useState(false);
  const started = set.owned > 0;

  async function open() {
    setOpening(true);
    try {
      const product = await getProductForSpecies(species.speciesId);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={[styles.edge, { backgroundColor: st.main }]}>
      <View style={[styles.card, { borderColor: st.main }]}>
        <Text style={[styles.kicker, { color: st.deep }]}>Next for your collection</Text>
        <View style={styles.row}>
          <View style={[styles.picture, { backgroundColor: st.tint }]}>
            <SpeciesPicture species={species} set={st} glyphSize={64} />
          </View>
          <View style={styles.body}>
            <Text style={styles.name} numberOfLines={2}>
              {species.name}
            </Text>
            <Text style={styles.sub}>
              {started ? `Finish your ${st.label} set: ${set.owned} of ${set.total}` : `Start your ${st.label} set`}
            </Text>
          </View>
        </View>
        <Button label="See the keepsake" loading={opening} onPress={open} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 24, paddingBottom: 4 },
  card: { borderRadius: 24, borderWidth: 2, backgroundColor: colors.card, padding: 16, gap: 12 },
  kicker: { fontFamily: font.extrabold, fontSize: 13.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  picture: { width: 84, height: 84, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
  name: { fontFamily: font.display, fontSize: 21, color: colors.ink },
  sub: { fontFamily: font.bold, fontSize: 14, color: colors.inkSoft },
});
