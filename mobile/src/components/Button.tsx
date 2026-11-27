import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, edge, font, line } from '../theme';

type Variant = 'primary' | 'secondary' | 'sand' | 'outline' | 'outlineDark';

const bg: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.card,
  sand: colors.sand,
  outline: 'transparent',
  outlineDark: 'transparent',
};
const fg: Record<Variant, string> = {
  primary: colors.onDark,
  secondary: colors.ink,
  sand: colors.ink,
  outline: colors.sand,
  outlineDark: colors.ink,
};
/** The solid darker bottom edge that makes a button look pressable. */
const shade: Partial<Record<Variant, string>> = {
  primary: colors.primaryDark,
  secondary: line,
  sand: colors.sandEdge,
};

const HEIGHT = 56;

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
  const edgeColor = shade[variant];
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} style={[styles.wrap, { opacity: disabled ? 0.5 : 1 }, style]}>
      {({ pressed }) => {
        // The face sinks into its edge while pressed, like a toy button.
        const drop = edgeColor ? (pressed ? edge.width - edge.pressed : 0) : 0;
        return (
          <View style={[styles.slot, edgeColor ? { backgroundColor: edgeColor, paddingBottom: edge.width - drop } : null]}>
            <View
              style={[
                styles.face,
                {
                  marginTop: drop,
                  backgroundColor: bg[variant],
                  borderWidth: isOutline || variant === 'secondary' ? 1.5 : 0,
                  borderColor: variant === 'outline' ? 'rgba(255,233,210,0.45)' : variant === 'secondary' ? line : 'rgba(27,42,65,0.15)',
                  opacity: !edgeColor && pressed ? 0.85 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={fg[variant]} />
              ) : (
                <Text style={[styles.label, { color: fg[variant] }]} numberOfLines={1}>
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
  label: { fontFamily: font.display, fontSize: 18 },
});
