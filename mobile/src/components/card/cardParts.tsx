import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';
import type { RarityStyle, SetStyle } from './cardStyle';

/**
 * The physical card: a thick habitat-coloured border with a darker bottom edge,
 * then a metallic rarity frame, then the content clipped to rounded corners.
 * `s` is the scale factor (1 = the size the card was designed at).
 */
export function CardShell({
  set,
  rarity,
  width,
  height,
  s,
  border,
  children,
}: {
  set: SetStyle;
  rarity: RarityStyle;
  width: number;
  height: number;
  s: number;
  /** Border thickness at scale 1. */
  border: number;
  children: React.ReactNode;
}) {
  const r = 22 * s;
  const edgeH = Math.max(3, 4 * s);
  return (
    <View style={{ width, height, borderRadius: r, backgroundColor: set.deep }}>
      <View style={{ flex: 1, marginBottom: edgeH, borderRadius: r, backgroundColor: set.main, padding: border * s }}>
        <LinearGradient
          colors={[rarity.frame, rarity.shine, rarity.frame, rarity.shine, rarity.frame]}
          locations={[0, 0.3, 0.55, 0.8, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, borderRadius: r - border * s * 0.6, padding: Math.max(2.5, 4 * s) }}
        >
          <View style={[styles.content, { borderRadius: r - border * s }]}>{children}</View>
        </LinearGradient>
      </View>
    </View>
  );
}

/** The habitat label in the card's top-left corner. */
export function HabitatTag({ set, s, name, starred }: { set: SetStyle; s: number; name?: string; starred?: boolean }) {
  // With a name (the big card) it's the name pill; without, a small caps habitat tag.
  return (
    <View style={[styles.tag, { backgroundColor: set.main, borderRadius: 999, paddingLeft: 8 * s, paddingRight: (name ? 12 : 10) * s, height: (name ? 40 : 24) * s, gap: 5 * s }]}>
      <Icon name={set.icon} size={(name ? 20 : 13) * s} color={colors.onDark} />
      {name ? (
        <Text style={[styles.tagName, { fontSize: 22 * s }]} numberOfLines={1}>
          {name}
        </Text>
      ) : (
        <Text style={[styles.tagLabel, { fontSize: 11 * s, letterSpacing: 0.8 * s }]}>{set.label.toUpperCase()}</Text>
      )}
      {starred ? <Icon name="starFill" size={18 * s} color={colors.gold} /> : null}
    </View>
  );
}

/** The rarity medallion in the card's top-right corner: a star on gold or bronze. */
export function Medallion({ rarity, size }: { rarity: RarityStyle; size: number }) {
  return (
    <View style={[styles.medal, { width: size, height: size, borderRadius: size / 2, backgroundColor: rarity.frame, borderWidth: Math.max(2, size * 0.08) }]}>
      <Icon name="starFill" size={size * 0.56} color={rarity.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, overflow: 'hidden', backgroundColor: colors.card },
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  tagName: { fontFamily: font.display, color: colors.onDark, flexShrink: 1 },
  tagLabel: { fontFamily: font.black, color: colors.onDark },
  medal: { alignItems: 'center', justifyContent: 'center', borderColor: 'rgba(255,255,255,0.55)' },
});
