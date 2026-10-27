import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

/** On/off switch. `dark` styles the off-track for dark sheets. */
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
  track: { width: 48, height: 28, borderRadius: 999, padding: 3, justifyContent: 'center' },
  trackLight: { backgroundColor: 'rgba(34,48,30,0.15)' },
  trackDark: { backgroundColor: 'rgba(232,223,200,0.18)' },
  trackOn: { backgroundColor: colors.primary },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.onDark },
  knobOn: { alignSelf: 'flex-end' },
});
