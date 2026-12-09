import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { colors } from '@/theme';

/** The "expert" sticker earned by passing a quiz: a gold seal with a star. */
export function ExpertSeal({ size = 30 }: { size?: number }) {
  return (
    <View
      style={[styles.edge, { width: size, height: size + 2, borderRadius: size / 2 }]}
      accessibilityLabel="Expert sticker earned"
      accessibilityRole="image"
    >
      <View style={[styles.face, { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2, size / 14) }]}>
        <Icon name="starFill" size={Math.round(size * 0.56)} color={colors.card} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { backgroundColor: colors.goldDeep },
  face: { backgroundColor: colors.gold, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
