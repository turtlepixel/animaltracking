import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmailTakenError, getMyAnimals, startEmailAuth, verifyEmailCode, type EmailAuthMode } from '@/api';
import { useAuth } from '@/auth';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { authErrorMessage, cleanOtp, isOtpReady, isValidEmail, normalizeEmail, warnGuestBeforeSignIn } from '@/email';
import { useKeyboardPadding } from '@/keyboard';
import { Icon } from '@/components/Icon';
import { Dialog } from '@/dialog';
import { colors, font } from '@/theme';

const RESEND_SECONDS = 30;

/**
 * Email sign-in with a one-time code.
 *   link     — a guest adds an email to the account they're on (keeps animals)
 *   sign-in  — switch to an existing account on this device
 */
export default function SignIn() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const { session } = useAuth();
  const isGuest = !session || !!session.user.is_anonymous;
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [mode, setMode] = useState<EmailAuthMode>(params.mode === 'sign-in' || !isGuest ? 'sign-in' : 'link');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // How much a guest would leave behind by switching accounts.
  const [adoptionCount, setAdoptionCount] = useState(0);
  useEffect(() => {
    if (!isGuest) return;
    getMyAnimals()
      .then((a) => setAdoptionCount(a.length))
      .catch(() => {});
  }, [isGuest]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send(m: EmailAuthMode = mode, warned = false) {
    const addr = normalizeEmail(email);
    if (!isValidEmail(addr)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!warned && warnGuestBeforeSignIn({ mode: m, isGuest, adoptionCount })) {
      Dialog.alert(
        'Switch to another account?',
        `You're following ${adoptionCount} animal${adoptionCount === 1 ? '' : 's'} as a guest. Signing in to another account leaves ${
          adoptionCount === 1 ? 'it' : 'them'
        } behind for good. To keep ${adoptionCount === 1 ? 'it' : 'them'}, save this collection with a new email instead.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in anyway', style: 'destructive', onPress: () => send(m, true) },
        ],
      );
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await startEmailAuth(addr, m);
      setMode(m);
      setStep('code');
      setCode('');
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      if (e instanceof EmailTakenError) {
        Dialog.alert(
          'That email already has an account',
          'Sign in to it instead? The animals on this guest account will not move over to it.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign in', onPress: () => send('sign-in', true) },
          ],
        );
      } else {
        setError(authErrorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!isOtpReady(code)) {
      setError('Enter the code from the email.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await verifyEmailCode(normalizeEmail(email), code, mode);
      // Linking keeps you where you were; signing in lands on your animals.
      if (mode === 'link' && router.canGoBack()) router.back();
      else router.replace('/cards');
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'link' ? 'Save your collection' : 'Sign in';
  const subtitle =
    mode === 'link'
      ? 'Add your email so you can sign back in on any phone. Your animals stay on this account.'
      : 'We will email you a code to sign in to your account.';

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
        <Icon name="close" size={18} color={colors.ink} />
      </Pressable>

      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.sub}>{step === 'email' ? subtitle : `Enter the code we sent to ${normalizeEmail(email)}.`}</Text>

      {step === 'email' ? (
        <>
          <Input
            {...kb.field('email')}
            label="Email"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (error) setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            placeholder="you@example.com"
            error={error}
            returnKeyType="send"
            onSubmitEditing={() => send()}
            style={{ marginTop: 26 }}
          />
          <Button label="Continue" loading={busy} onPress={() => send()} style={{ marginTop: 18 }} />
          {isGuest ? (
            <Text style={styles.link} onPress={() => setMode(mode === 'link' ? 'sign-in' : 'link')}>
              {mode === 'link' ? 'I already have an account' : 'New here? Save this collection instead'}
            </Text>
          ) : null}
        </>
      ) : (
        <>
          <Input
            {...kb.field('code')}
            label="Code"
            value={code}
            onChangeText={(t) => {
              setCode(cleanOtp(t));
              if (error) setError(null);
            }}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            placeholder="123456"
            maxLength={10}
            error={error}
            returnKeyType="done"
            onSubmitEditing={verify}
            style={{ marginTop: 26 }}
          />
          <Button label="Verify" loading={busy} disabled={!isOtpReady(code)} onPress={verify} style={{ marginTop: 18 }} />
          <Text style={[styles.link, cooldown > 0 && styles.linkOff]} onPress={cooldown > 0 || busy ? undefined : () => send()}>
            {cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}
          </Text>
          <Text style={styles.link} onPress={() => setStep('email')}>
            Use a different email
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.ink, fontSize: 16, fontFamily: font.extrabold },
  h1: { fontFamily: font.display, fontSize: 28, color: colors.ink, marginTop: 30 },
  sub: { fontFamily: font.semibold, fontSize: 15, color: colors.muted, marginTop: 8, lineHeight: 22 },
  link: { textAlign: 'center', fontFamily: font.extrabold, fontSize: 14, color: colors.primary, marginTop: 16, paddingVertical: 4 },
  linkOff: { color: colors.faint },
});
