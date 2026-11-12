import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { extractCode } from '@/api';
import { CLAIM_CODE_INPUT_MAX, formatClaimCode } from '@/claimCode';
import { useKeyboardPadding } from '@/keyboard';
import { Icon } from '@/components/Icon';
import { colors, font, radius } from '@/theme';

export default function Claim() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [code, setCode] = useState('');
  const clean = extractCode(code);
  const valid = clean.length >= 6;

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 + kb.pad, paddingHorizontal: 24 }}
    >
      <Pressable onPress={() => router.back()} style={styles.close} accessibilityLabel="Close">
        <Icon name="close" size={18} color={colors.onDark} />
      </Pressable>

      <Text style={styles.h1}>Enter your code</Text>
      <Text style={styles.sub}>Find the code printed under the QR on the card that came with your keepsake.</Text>

      <TextInput
        {...kb.field('code')}
        value={code}
        onChangeText={(t) => setCode(formatClaimCode(t))}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="ABCD-EFGH-JK"
        placeholderTextColor={colors.onDarkFaint}
        style={styles.input}
        maxLength={CLAIM_CODE_INPUT_MAX}
        returnKeyType="go"
        onSubmitEditing={() => valid && router.replace({ pathname: '/reveal', params: { code: clean } })}
      />

      <Button
        label="Claim my animal"
        variant="sand"
        onPress={() => router.replace({ pathname: '/reveal', params: { code: clean } })}
        disabled={!valid}
        style={{ marginTop: 22 }}
      />
      <Text style={styles.alt} onPress={() => router.replace('/scan')}>
        Scan the QR instead
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(247,242,231,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.onDark, fontSize: 16, fontFamily: font.extrabold },
  h1: { fontFamily: font.display, fontSize: 28, color: colors.onDark, marginTop: 40 },
  sub: { fontFamily: font.semibold, fontSize: 15, color: colors.onDarkSoft, marginTop: 8, lineHeight: 22 },
  input: {
    marginTop: 26,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.night2,
    borderWidth: 1.5,
    borderColor: colors.gold,
    paddingHorizontal: 20,
    fontFamily: font.black,
    fontSize: 22,
    letterSpacing: 3,
    color: colors.onDark,
  },
  alt: {
    textAlign: 'center',
    fontFamily: font.bold,
    fontSize: 13.5,
    color: colors.onDarkSoft,
    marginTop: 14,
    paddingVertical: 6,
  },
});
