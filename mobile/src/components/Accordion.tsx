import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius } from '@/theme';

/** A titled list of expandable question/answer rows. */
export function Accordion({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (items.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.card}>
        {items.map((it, i) => {
          const on = open === i;
          return (
            <View key={i} style={i < items.length - 1 && styles.divider}>
              <Pressable style={styles.row} onPress={() => setOpen(on ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: on }}>
                <Text style={styles.q}>{it.q}</Text>
                <Text style={styles.sign}>{on ? '−' : '+'}</Text>
              </Pressable>
              {on ? <Text style={styles.a}>{it.a}</Text> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontFamily: font.black, fontSize: 18, color: colors.ink },
  card: { borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', overflow: 'hidden' },
  divider: { borderBottomWidth: 1, borderBottomColor: 'rgba(34,48,30,0.08)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  q: { flex: 1, fontFamily: font.extrabold, fontSize: 14.5, color: colors.ink },
  sign: { fontFamily: font.black, fontSize: 20, color: colors.primary },
  a: { fontFamily: font.semibold, fontSize: 14, lineHeight: 21, color: colors.inkSoft, paddingHorizontal: 16, paddingBottom: 16, marginTop: -4 },
});
