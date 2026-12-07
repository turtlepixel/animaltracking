import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { colors, font, line } from '@/theme';

/** A titled card of expandable question/answer rows. */
export function Accordion({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (items.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.edge}>
        <View style={styles.card}>
          {items.map((it, i) => {
            const on = open === i;
            return (
              <View key={i} style={i < items.length - 1 && styles.divider}>
                <Pressable style={styles.row} onPress={() => setOpen(on ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: on }}>
                  <Text style={styles.q}>{it.q}</Text>
                  <View style={[styles.sign, on && styles.signOn]}>
                    <Icon name={on ? 'minus' : 'plus'} size={16} color={on ? colors.onDark : colors.ink} />
                  </View>
                </Pressable>
                {on ? <Text style={styles.a}>{it.a}</Text> : null}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontFamily: font.display, fontSize: 21, color: colors.ink },
  edge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 22, backgroundColor: colors.card, borderWidth: 1.5, borderColor: line, overflow: 'hidden' },
  divider: { borderBottomWidth: 1.5, borderBottomColor: line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  q: { flex: 1, fontFamily: font.extrabold, fontSize: 15.5, color: colors.ink },
  sign: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.tan, alignItems: 'center', justifyContent: 'center' },
  signOn: { backgroundColor: colors.primary },
  a: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft, paddingHorizontal: 16, paddingBottom: 16, marginTop: -4 },
});
