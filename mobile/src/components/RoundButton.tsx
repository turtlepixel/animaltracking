import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { colors, font } from '@/theme';

/** A white round icon button with a soft pressable edge, for use over art and maps. */
export function RoundButton({
  icon,
  label,
  onPress,
  accessibilityLabel,
  active,
  size = 46,
  style,
}: {
  icon?: IconName;
  /** Short text instead of an icon, e.g. "3D". */
  label?: string;
  onPress?: () => void;
  accessibilityLabel: string;
  active?: boolean;
  size?: number;
  style?: ViewStyle;
}) {
  const fg = active ? colors.onDark : colors.ink;
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={style}>
      {({ pressed }) => (
        <View style={[styles.edge, { width: size, height: size + 3, borderRadius: size / 2, paddingTop: pressed ? 2 : 0 }]}>
          <View
            style={[
              styles.face,
              { width: size, height: size, borderRadius: size / 2, backgroundColor: active ? colors.primary : colors.card },
            ]}
          >
            {icon ? <Icon name={icon} size={Math.round(size * 0.46)} color={fg} /> : null}
            {label ? <Text style={[styles.label, { color: fg }]}>{label}</Text> : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { backgroundColor: 'rgba(27,42,65,0.18)' },
  face: { alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.display, fontSize: 16 },
});
