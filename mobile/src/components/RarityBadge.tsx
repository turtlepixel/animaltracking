import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { font, radius } from '../theme';
import { tierOf, type Rarity } from '../rarity';

export function RarityBadge({
  rarity,
  compact,
  style,
}: {
  rarity?: Rarity | null;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = tierOf(rarity);
  const badge = [compact ? styles.badgeCompact : styles.badge, style];
  const inner = (
    <Text style={[compact ? styles.textCompact : styles.text, { color: t.fg }]}>{t.label}</Text>
  );

  if (t.gradient) {
    return (
      <LinearGradient colors={t.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={badge}>
        {inner}
      </LinearGradient>
    );
  }
  return <View style={[badge, { backgroundColor: t.bg }]}>{inner}</View>;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.8 },
  badgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  textCompact: { fontFamily: font.black, fontSize: 8, letterSpacing: 1 },
});
