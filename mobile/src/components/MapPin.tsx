import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font } from '@/theme';

/**
 * A numbered teardrop map pin for a journey stop. Its tip is the bottom centre,
 * so anchor the marker at { x: 0.5, y: 1 }. The selected stop turns navy.
 */
export function MapPin({ n, selected, size = 34 }: { n: number; selected?: boolean; size?: number }) {
  const fill = selected ? colors.ink : colors.primary;
  return (
    <View style={[styles.wrap, { width: size, height: size * 1.32 }]}>
      <View style={[styles.head, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill }]}>
        <Text style={[styles.n, { fontSize: size * 0.48 }]}>{n}</Text>
      </View>
      <View
        style={[
          styles.tip,
          { borderLeftWidth: size * 0.26, borderRightWidth: size * 0.26, borderTopWidth: size * 0.38, borderTopColor: fill, marginTop: -size * 0.08 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  head: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.card, zIndex: 1 },
  n: { fontFamily: font.display, color: colors.onDark, marginTop: -1 },
  tip: { width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});
