import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { colors, font, line } from '@/theme';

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
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.tan,
    borderRadius: 999,
    borderBottomWidth: 3,
    borderBottomColor: line,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  btn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: font.display, fontSize: 18, color: colors.ink, minWidth: 22, textAlign: 'center' },
});
