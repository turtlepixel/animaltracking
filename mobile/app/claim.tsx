import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { extractCode } from '@/api';
import { colors, font, radius } from '@/theme';

// Show the code as XXXX-XXXX: strip junk, uppercase, drop a dash in after 4.
function formatCode(raw: string): string {
  const c = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

export default function Claim() {
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const clean = extractCode(code);
  const valid = clean.length >= 6;

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 30 }]}>
      <Text style={styles.eyebrow}>CLAIM YOUR ANIMAL</Text>
      <Text style={styles.h1}>Enter your code</Text>
      <Text style={styles.sub}>
        Find the 8-character code printed under the QR on your product tag.
      </Text>

      <TextInput
        value={code}
        onChangeText={(t) => setCode(formatCode(t))}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="WNDR-8K4T"
        placeholderTextColor={colors.faint}
        style={styles.input}
        maxLength={9}
      />

      <Button
        label="Claim my animal"
        onPress={() => router.replace({ pathname: '/reveal', params: { code: clean } })}
        disabled={!valid}
        style={{ marginTop: 22 }}
      />
      <Text style={styles.alt} onPress={() => router.replace('/scan')}>
        Scan the QR instead
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: 28 },
  eyebrow: { fontFamily: font.extrabold, fontSize: 13, letterSpacing: 2, color: colors.muted },
  h1: { fontFamily: font.black, fontSize: 28, color: colors.ink, marginTop: 8 },
  sub: { fontFamily: font.semibold, fontSize: 14.5, color: colors.muted, marginTop: 6, lineHeight: 22 },
  input: {
    marginTop: 26,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingHorizontal: 20,
    fontFamily: font.black,
    fontSize: 22,
    letterSpacing: 4,
    color: colors.ink,
  },
  alt: {
    textAlign: 'center',
    fontFamily: font.bold,
    fontSize: 13,
    color: colors.muted,
    marginTop: 14,
    paddingVertical: 6,
  },
});
