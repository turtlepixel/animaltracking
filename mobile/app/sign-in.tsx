import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmailTakenError, getMyAnimals, startEmailAuth, verifyEmailCode, type EmailAuthMode } from '@/api';
import { useAuth } from '@/auth';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { RoundButton } from '@/components/RoundButton';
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
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 + kb.pad, paddingHorizontal: 18 }}
    >
      <RoundButton icon="close" accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />

      <View style={styles.badge}>
        <Icon name={step === 'code' ? 'mail' : mode === 'link' ? 'shield' : 'user'} size={32} color={colors.primary} />
      </View>
      <Text style={styles.h1}>{step === 'code' ? 'Check your email' : title}</Text>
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
          <Button label={mode === 'link' ? 'Send my code' : 'Email me a code'} loading={busy} onPress={() => send()} style={{ marginTop: 18 }} />
          {isGuest ? (
            <Button
              label={mode === 'link' ? 'I already have an account' : 'Save this collection instead'}
              variant="secondary"
              onPress={() => setMode(mode === 'link' ? 'sign-in' : 'link')}
              style={{ marginTop: 12 }}
            />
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
          <Button label={mode === 'link' ? 'Save my collection' : 'Sign in'} loading={busy} disabled={!isOtpReady(code)} onPress={verify} style={{ marginTop: 18 }} />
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
  badge: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  h1: { fontFamily: font.display, fontSize: 32, color: colors.ink, marginTop: 14 },
  sub: { fontFamily: font.semibold, fontSize: 16, color: colors.inkSoft, marginTop: 6, lineHeight: 23 },
  link: { textAlign: 'center', fontFamily: font.extrabold, fontSize: 15, color: colors.primaryDark, marginTop: 16, paddingVertical: 6 },
  linkOff: { color: colors.muted },
});
