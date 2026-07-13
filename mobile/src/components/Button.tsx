import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, font, radius } from '../theme';

type Variant = 'primary' | 'sand' | 'outline' | 'outlineDark';

const bg: Record<Variant, string> = {
  primary: colors.primary,
  sand: colors.sand,
  outline: 'transparent',
  outlineDark: 'transparent',
};
const fg: Record<Variant, string> = {
  primary: colors.onDark,
  sand: colors.ink,
  outline: colors.sand,
  outlineDark: colors.ink,
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const isOutline = variant === 'outline' || variant === 'outlineDark';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg[variant],
          borderWidth: isOutline ? 1.5 : 0,
          borderColor: variant === 'outline' ? 'rgba(232,223,200,0.45)' : 'rgba(34,48,30,0.15)',
          opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} />
      ) : (
        <Text style={[styles.label, { color: fg[variant] }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  label: { fontFamily: font.black, fontSize: 16.5 },
});
