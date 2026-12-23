import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyReferrals, redeemInvite } from '@/api';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { ReferralCard } from '@/components/ReferralCard';
import { RoundButton } from '@/components/RoundButton';
import { useKeyboardPadding } from '@/keyboard';
import { parseInviteCode } from '@/referral';
import { colors, font, habitat, line } from '@/theme';
import type { ReferralStatus } from '@/types';

/**
 * Invite friends: your own code to share (and the reward it earns) first, then
 * a box for a friend's code. A deep link (wanderwild://invite/<code>) opens
 * with the friend's code filled in, so that box leads instead.
 */
export function InviteForm({ initialCode = '' }: { initialCode?: string }) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const field = kb.field('code');
  const [input, setInput] = useState(initialCode.toUpperCase());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [mine, setMine] = useState<ReferralStatus | null>(null);
  const code = parseInviteCode(input);
  const fromLink = initialCode.length > 0;

  useEffect(() => {
    // Hidden until migration 0012 is applied (the RPC fails before then).
    getMyReferrals()
      .then(setMine)
      .catch(() => setMine(null));
  }, []);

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

  const enterCode = (
    <View style={styles.edge}>
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name="gift" size={22} color={colors.ink} />
          <Text style={styles.cardTitle}>Got a friend's code?</Text>
        </View>
        <Text style={styles.text}>For new explorers who haven't claimed an animal yet.</Text>
        <TextInput
          ref={field.ref}
          value={input}
          onChangeText={(t) => {
            setInput(t.toUpperCase());
            if (error) setError(null);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="ABCD2345"
          placeholderTextColor={colors.muted}
          style={[styles.input, focused && styles.inputFocused]}
          maxLength={40}
          returnKeyType="go"
          onSubmitEditing={accept}
          onFocus={() => {
            setFocused(true);
            field.onFocus(); // keeps the keyboard fix scrolling the field into view
          }}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Friend's invite code"
        />
        {error ? <Chip tone="danger" icon="info" label={error} style={{ maxWidth: '100%' }} /> : null}
        <Button label="Accept invite" loading={busy} disabled={!code} onPress={accept} />
      </View>
    </View>
  );

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 + kb.pad, paddingHorizontal: 18, gap: 16 }}
    >
      <View style={styles.header}>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} />
        <Text style={styles.h1}>Invite friends</Text>
      </View>

      {joined ? (
        <View style={[styles.success, { backgroundColor: habitat.forest.tint, borderBottomColor: habitat.forest.main }]}>
          <View style={styles.successIcon}>
            <Icon name="check" size={30} color={habitat.forest.ink} />
          </View>
          <Text style={[styles.successTitle, { color: habitat.forest.ink }]}>You joined {joined}'s pack</Text>
          <Text style={styles.text}>Scan the card from your first keepsake to meet your animal. It also counts toward your friend's reward.</Text>
          <Button label="Start exploring" onPress={() => router.replace('/cards')} style={{ alignSelf: 'stretch', marginTop: 6 }} />
        </View>
      ) : (
        <>
          {fromLink ? enterCode : null}
          {mine ? (
            <>
              <Text style={styles.h2}>Your invite</Text>
              <ReferralCard status={mine} codeLink={false} />
            </>
          ) : null}
          {!fromLink ? enterCode : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink },
  h2: { fontFamily: font.display, fontSize: 21, color: colors.ink, marginBottom: -4 },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  text: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft },
  input: {
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.cream,
    borderWidth: 2.5,
    borderColor: line,
    paddingHorizontal: 18,
    fontFamily: font.display,
    fontSize: 24,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: 'center',
  },
  inputFocused: { borderColor: colors.primary },
  success: { alignItems: 'center', gap: 8, borderRadius: 26, padding: 22, borderBottomWidth: 4 },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontFamily: font.display, fontSize: 26, textAlign: 'center' },
});
