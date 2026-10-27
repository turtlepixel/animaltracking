import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font } from '@/theme';

// Placeholder until the Impact overview lands (plan Task 14).
export default function Impact() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { paddingTop: insets.top + 16 }]}>
      <Text style={styles.h1}>Your Impact</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night, paddingHorizontal: 22 },
  h1: { fontFamily: font.black, fontSize: 30, color: colors.onDark },
});
