import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { colors } from '@/theme';

/** Three stars, `n` of them filled: the "Where next?" score. */
export function Stars({ n, size = 30 }: { n: number; size?: number }) {
  return (
    <View style={styles.row} accessibilityLabel={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Icon key={i} name={i < n ? 'starFill' : 'star'} size={size} color={i < n ? colors.gold : colors.sandDim} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 6 } });
