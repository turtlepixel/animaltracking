import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font } from '@/theme';

/** Where the page's facts come from: plain text for grown-ups, no links out of the app. */
export function SourcesList({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.head}>Sources</Text>
      {names.map((n) => (
        <Text key={n} style={styles.name}>
          {n}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, gap: 2 },
  head: { fontFamily: font.extrabold, fontSize: 13, color: colors.muted, marginBottom: 2 },
  name: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.muted },
});
