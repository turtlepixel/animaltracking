import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { haptic } from '@/haptics';
import { colors, font, line } from '@/theme';

/** A two-or-more way switch, e.g. "My cards | Learn & play". */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => {
              if (on) return;
              haptic('light');
              onChange(o.id);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.option, on && styles.on]}
          >
            <Text style={[styles.label, on && styles.labelOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', backgroundColor: colors.sandDim, borderRadius: 999, padding: 4, gap: 4 },
  option: { flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.card, borderBottomWidth: 3, borderBottomColor: line },
  label: { fontFamily: font.display, fontSize: 16, color: colors.inkSoft },
  labelOn: { color: colors.ink },
});
