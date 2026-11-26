import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { redeemInvite } from '@/api';
import { Button } from '@/components/Button';
import { useKeyboardPadding } from '@/keyboard';
import { parseInviteCode } from '@/referral';
import { Icon } from '@/components/Icon';
import { colors, font, radius } from '@/theme';

/** Enter (or confirm a deep-linked) friend's invite code. */
export function InviteForm({ initialCode = '' }: { initialCode?: string }) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [input, setInput] = useState(initialCode.toUpperCase());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const code = parseInviteCode(input);

  async function accept() {
    if (!code) {
      setError('That doesn’t look like an invite code.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const r = await redeemInvite(code);
      setJoined(r.referrer_name ?? 'a friend');
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(msg ? msg.charAt(0).toUpperCase() + msg.slice(1) + '.' : 'Could not use that code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 + kb.pad, paddingHorizontal: 24 }}
    >
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} style={styles.close} accessibilityLabel="Close">
        <Icon name="close" size={18} color={colors.onDark} />
      </Pressable>

      {joined ? (
        <>
          <Text style={styles.h1}>You joined {joined}'s pack</Text>
          <Text style={styles.sub}>Scan the card from your first keepsake to meet your animal. It also counts toward your friend's reward.</Text>
          <Button label="Start exploring" variant="sand" onPress={() => router.replace('/cards')} style={{ marginTop: 26 }} />
        </>
      ) : (
        <>
          <Text style={styles.h1}>Have an invite code?</Text>
          <Text style={styles.sub}>Enter the code a friend shared with you. Invite codes are for new explorers who haven't claimed an animal yet.</Text>
          <TextInput
            {...kb.field('code')}
            value={input}
            onChangeText={(t) => {
              setInput(t.toUpperCase());
              if (error) setError(null);
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="ABCD2345"
            placeholderTextColor={colors.onDarkFaint}
            style={styles.input}
            maxLength={40}
            returnKeyType="go"
            onSubmitEditing={accept}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label="Accept invite" variant="sand" loading={busy} disabled={!code} onPress={accept} style={{ marginTop: 18 }} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,234,0.14)', alignItems: 'center', justifyContent: 'center' },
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
  error: { fontFamily: font.bold, fontSize: 13, color: colors.terracotta, marginTop: 10 },
});
