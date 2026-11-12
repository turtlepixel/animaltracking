import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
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
          <Icon name="trash" size={17} color={colors.terracotta} />
        ) : (
          <Icon name="minus" size={17} color={minusDisabled ? colors.faint : colors.ink} />
        )}
      </Pressable>
      <Text style={styles.count}>{value}</Text>
      <Pressable style={styles.btn} disabled={value >= max} onPress={() => onChange(value + 1)} accessibilityLabel="Increase quantity" hitSlop={6}>
        <Icon name="plus" size={17} color={value >= max ? colors.faint : colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(27,42,65,0.12)', paddingHorizontal: 4, paddingVertical: 3 },
  btn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sign: { fontFamily: font.black, fontSize: 19, color: colors.ink, marginTop: -2 },
  disabled: { color: colors.faint },
  count: { fontFamily: font.black, fontSize: 16, color: colors.ink, minWidth: 18, textAlign: 'center' },
});
