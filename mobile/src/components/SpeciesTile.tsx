import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SetSpecies } from '@/cardCatalog';
import type { SetStyle } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { ExpertSeal } from '@/components/learn/ExpertSeal';
import { SpeciesPicture } from '@/components/SpeciesAvatars';
import { colors, font } from '@/theme';

/** A species with animals you haven't met yet, on the habitat page. */
export function SpeciesTile({
  species,
  set,
  width,
  onPress,
  expert = false,
}: {
  species: SetSpecies;
  set: SetStyle;
  width: number;
  onPress: () => void;
  /** You passed this species' quiz. */
  expert?: boolean;
}) {
  const left = species.total - species.owned;
  const status = species.owned > 0 ? `${left} more to meet` : `${left} to meet`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${species.name}, ${status}`}
      style={({ pressed }) => [
        styles.tile,
        { width, borderColor: `${set.main}88`, backgroundColor: set.tint },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={[styles.picture, { height: width * 0.66 }]}>
        <View style={[StyleSheet.absoluteFill, styles.center, styles.faded]}>
          <SpeciesPicture species={species} set={set} glyphSize={width * 0.5} />
        </View>
        <View style={styles.lock}>
          <Icon name="lock" size={15} color={colors.ink} />
        </View>
        {expert ? (
          <View style={styles.seal}>
            <ExpertSeal size={28} />
          </View>
        ) : null}
      </View>
      <View style={styles.plate}>
        <Text style={styles.name} numberOfLines={2}>
          {species.name}
        </Text>
        <Text style={styles.status}>{status}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', overflow: 'hidden' },
  picture: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  faded: { opacity: 0.6 },
  lock: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seal: { position: 'absolute', top: 8, left: 8 },
  // Two lines are reserved so tiles side by side stay the same height.
  plate: { backgroundColor: colors.card, padding: 10, minHeight: 78, justifyContent: 'center' },
  name: { fontFamily: font.display, fontSize: 16, lineHeight: 19, color: colors.ink },
  status: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft, marginTop: 3 },
});
