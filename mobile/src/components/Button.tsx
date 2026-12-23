import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, edge, font, line } from '../theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'sand' | 'outline' | 'outlineDark';

const bg: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.card,
  danger: colors.card,
  sand: colors.sand,
  outline: 'transparent',
  outlineDark: 'transparent',
};
const fg: Record<Variant, string> = {
  primary: colors.onDark,
  secondary: colors.ink,
  danger: colors.terracotta,
  sand: colors.ink,
  outline: colors.sand,
  outlineDark: colors.ink,
};
/** The solid darker bottom edge that makes a button look pressable. */
const shade: Partial<Record<Variant, string>> = {
  primary: colors.primaryDark,
  secondary: line,
  danger: colors.primaryTint,
  sand: colors.sandEdge,
};

const HEIGHT = 56;

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  size = 'md',
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  /** sm: a compact button for rows and cards. */
  size?: 'md' | 'sm';
  style?: ViewStyle;
}) {
  const isOutline = variant === 'outline' || variant === 'outlineDark';
  const edgeColor = shade[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[styles.wrap, { opacity: disabled ? 0.5 : 1 }, style]}
    >
      {({ pressed }) => {
        // The face sinks into its edge while pressed, like a toy button.
        const drop = edgeColor ? (pressed ? edge.width - edge.pressed : 0) : 0;
        return (
          <View style={[styles.slot, size === 'sm' && { borderRadius: 14 }, edgeColor ? { backgroundColor: edgeColor, paddingBottom: edge.width - drop } : null]}>
            <View
              style={[
                styles.face,
                size === 'sm' && styles.faceSm,
                {
                  marginTop: drop,
                  backgroundColor: bg[variant],
                  borderWidth: isOutline || variant === 'secondary' || variant === 'danger' ? 1.5 : 0,
                  borderColor:
                    variant === 'outline'
                      ? 'rgba(255,233,210,0.45)'
                      : variant === 'secondary'
                        ? line
                        : variant === 'danger'
                          ? colors.primaryTint
                          : 'rgba(27,42,65,0.15)',
                  opacity: !edgeColor && pressed ? 0.85 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={fg[variant]} />
              ) : (
                <Text style={[styles.label, size === 'sm' && styles.labelSm, { color: fg[variant] }]} numberOfLines={1}>
                  {label}
                </Text>
              )}
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 18 },
  slot: { borderRadius: 18 },
  face: {
    height: HEIGHT,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  faceSm: { height: 42, borderRadius: 14, paddingHorizontal: 16 },
  label: { fontFamily: font.display, fontSize: 19 },
  labelSm: { fontSize: 16 },
});
