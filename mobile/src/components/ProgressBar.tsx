import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

/** A thick rounded progress bar: a pale track with a solid fill. */
export function ProgressBar({
  value,
  color,
  track,
  height = 10,
  style,
}: {
  value: number;
  color: string;
  track: string;
  height?: number;
  style?: ViewStyle;
}) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: track }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      {pct > 0 ? <View style={{ width: `${Math.max(pct * 100, 6)}%`, height: '100%', borderRadius: height / 2, backgroundColor: color }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', alignSelf: 'stretch' },
});
