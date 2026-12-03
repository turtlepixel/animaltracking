import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

/** Chunky on/off switch. `dark` styles the off-track for dark sheets. */
export function Toggle({ on, onToggle, dark, label }: { on: boolean; onToggle(): void; dark?: boolean; label?: string }) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      hitSlop={8}
      style={[styles.track, dark ? styles.trackDark : styles.trackLight, on && styles.trackOn]}
    >
      <View style={[styles.knob, on && styles.knobOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 56, height: 34, borderRadius: 999, paddingHorizontal: 4, justifyContent: 'center', borderBottomWidth: 3 },
  trackLight: { backgroundColor: colors.sandDim, borderBottomColor: colors.faint },
  trackDark: { backgroundColor: 'rgba(255,233,210,0.18)', borderBottomColor: 'rgba(255,233,210,0.28)' },
  trackOn: { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.card },
  knobOn: { alignSelf: 'flex-end' },
});
