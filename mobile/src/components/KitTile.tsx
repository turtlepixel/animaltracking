import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BiomeId } from '@/biomes';
import { Icon, type IconName } from '@/components/Icon';
import { colors, edge, font, habitat } from '@/theme';

/** A big coloured shortcut in Settings' "Your kit" grid. */
export function KitTile({ icon, label, detail, tone, onPress }: { icon: IconName; label: string; detail: string; tone: BiomeId; onPress: () => void }) {
  const t = habitat[tone];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}. ${detail}`} style={styles.slot}>
      {({ pressed }) => (
        <View style={[styles.edge, { backgroundColor: t.main, paddingTop: pressed ? edge.pressed : 0, paddingBottom: pressed ? edge.pressed : edge.width }]}>
          <View style={[styles.face, { backgroundColor: t.tint, borderColor: t.main }]}>
            <View style={styles.disc}>
              <Icon name={icon} size={22} color={t.ink} />
            </View>
            <Text style={[styles.label, { color: t.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {label}
            </Text>
            <Text style={styles.detail} numberOfLines={1}>
              {detail}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { width: '47%', flexGrow: 1 },
  edge: { borderRadius: 22 },
  face: { borderRadius: 22, borderWidth: 1.5, padding: 14 },
  disc: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  label: { fontFamily: font.display, fontSize: 18 },
  detail: { fontFamily: font.semibold, fontSize: 13, color: colors.inkSoft, marginTop: 1 },
});
