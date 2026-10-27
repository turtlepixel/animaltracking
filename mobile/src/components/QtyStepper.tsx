import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, font } from '@/theme';

/**
 * − qty + control. At 1 the minus becomes a trash icon (onChange(0) removes the
 * line) unless `allowRemove` is false, where it just disables.
 */
export function QtyStepper({
  value,
  onChange,
  max,
  allowRemove = true,
}: {
  value: number;
  onChange(n: number): void;
  max: number;
  allowRemove?: boolean;
}) {
  const atMin = value <= 1;
  const minusDisabled = atMin && !allowRemove;
  return (
    <View style={styles.wrap}>
      <Pressable
        style={styles.btn}
        disabled={minusDisabled}
        onPress={() => onChange(value - 1)}
        accessibilityLabel={atMin && allowRemove ? 'Remove' : 'Decrease quantity'}
        hitSlop={6}
      >
        {atMin && allowRemove ? (
          <Svg width={16} height={18} viewBox="0 0 16 18">
            <Path d="M1.5 4h13M6 4V2h4v2M3 4l1 12h8l1-12" fill="none" stroke={colors.terracotta} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
          </Svg>
        ) : (
          <Text style={[styles.sign, minusDisabled && styles.disabled]}>−</Text>
        )}
      </Pressable>
      <Text style={styles.count}>{value}</Text>
      <Pressable style={styles.btn} disabled={value >= max} onPress={() => onChange(value + 1)} accessibilityLabel="Increase quantity" hitSlop={6}>
        <Text style={[styles.sign, value >= max && styles.disabled]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(34,48,30,0.12)', paddingHorizontal: 4, paddingVertical: 3 },
  btn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sign: { fontFamily: font.black, fontSize: 19, color: colors.ink, marginTop: -2 },
  disabled: { color: colors.faint },
  count: { fontFamily: font.black, fontSize: 16, color: colors.ink, minWidth: 18, textAlign: 'center' },
});
