import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { RoundButton } from '@/components/RoundButton';
import { extractCode } from '@/api';
import { CLAIM_CODE_INPUT_MAX, formatClaimCode } from '@/claimCode';
import { useKeyboardPadding } from '@/keyboard';
import { Icon } from '@/components/Icon';
import { colors, font, line } from '@/theme';

/** Type the code from the keepsake's card, for when the QR won't scan. */
export default function Claim() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const field = kb.field('code');
  const clean = extractCode(code);
  const valid = clean.length >= 6;
  const go = () => valid && router.replace({ pathname: '/reveal', params: { code: clean } });

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 + kb.pad, paddingHorizontal: 18 }}
    >
      <RoundButton icon="close" accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />

      <View style={styles.badge}>
        <Icon name="cards" size={34} color={colors.primary} />
      </View>
      <Text style={styles.h1}>Enter your code</Text>
      <Text style={styles.sub}>It's printed under the QR code on the card that came with your keepsake.</Text>

      <View style={styles.edge}>
        <TextInput
          ref={field.ref}
          value={code}
          onChangeText={(t) => setCode(formatClaimCode(t))}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="ABCD-EFGH-JK"
          placeholderTextColor={colors.muted}
          style={[styles.input, focused && styles.inputFocused]}
          maxLength={CLAIM_CODE_INPUT_MAX}
          returnKeyType="go"
          onSubmitEditing={go}
          onFocus={() => {
            setFocused(true);
            field.onFocus(); // keeps the keyboard fix scrolling the field into view
          }}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Keepsake code"
        />
      </View>

      <Button label={valid ? 'Meet my animal' : 'Enter the full code'} onPress={go} disabled={!valid} style={{ marginTop: 22 }} />
      <Button label="Scan the QR instead" variant="secondary" onPress={() => router.replace('/scan')} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  badge: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink, marginTop: 14 },
  sub: { fontFamily: font.semibold, fontSize: 16, color: colors.inkSoft, marginTop: 6, lineHeight: 23 },
  edge: { marginTop: 26, borderRadius: 20, backgroundColor: line, paddingBottom: 4 },
  input: {
    height: 68,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 2.5,
    borderColor: line,
    paddingHorizontal: 20,
    fontFamily: font.display,
    fontSize: 26,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: 'center',
  },
  inputFocused: { borderColor: colors.primary },
});
