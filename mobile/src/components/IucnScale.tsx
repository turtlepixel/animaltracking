import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IUCN_LABEL, IUCN_SCALE, type IucnCode } from '@/iucn';
import { colors, font, iucn } from '@/theme';

// Light swatches need dark lettering to stay readable.
const DARK_TEXT: IucnCode[] = ['VU', 'NT', 'DD', 'NE'];

/** The nine-step Red List scale with the current category enlarged and labelled. */
export function IucnScale({ code }: { code: IucnCode }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{IUCN_LABEL[code]}</Text>
      <View style={styles.row}>
        {IUCN_SCALE.map((c) => {
          const on = c === code;
          return (
            <View
              key={c}
              style={[
                styles.dot,
                c === 'NE' && styles.dotNe,
                on && styles.dotOn,
                { backgroundColor: iucn[c] },
              ]}
              accessibilityLabel={on ? `Current status: ${IUCN_LABEL[c]}` : IUCN_LABEL[c]}
            >
              <Text style={[styles.code, on && styles.codeOn, { color: DARK_TEXT.includes(c) ? colors.ink : colors.onDark }]}>{c}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  label: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', opacity: 0.85 },
  dotOn: { width: 40, height: 40, borderRadius: 20, opacity: 1, borderWidth: 3, borderColor: colors.ink },
  dotNe: { borderWidth: 1, borderColor: colors.faint },
  code: { fontFamily: font.title, fontSize: 10 },
  codeOn: { fontSize: 12.5 },
});
