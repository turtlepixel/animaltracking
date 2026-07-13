import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { font, radius } from '../theme';
import { tierOf, type Rarity } from '../rarity';

export function RarityBadge({ rarity }: { rarity?: Rarity | null }) {
  const t = tierOf(rarity);
  const inner = <Text style={[styles.text, { color: t.fg }]}>{t.label}</Text>;

  if (t.gradient) {
    return (
      <LinearGradient
        colors={t.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.badge}
      >
        {inner}
      </LinearGradient>
    );
  }
  return <View style={[styles.badge, { backgroundColor: t.bg }]}>{inner}</View>;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.8 },
});
