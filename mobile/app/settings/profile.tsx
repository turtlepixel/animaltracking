import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteAccount, getMyProfile, updateDisplayName } from '@/api';
import { useAuth } from '@/auth';
import { clearOnboarded } from '@/onboarding';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { SettingsHeader } from '@/components/SettingsList';
import { useKeyboardPadding } from '@/keyboard';
import { validateDisplayName } from '@/profile';
import { Dialog } from '@/dialog';
import { colors, font, radius } from '@/theme';

export default function EditProfile() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { session } = useAuth();
  // Guests have no email; a linked account shows the one it signs in with.
  const email = session && !session.user.is_anonymous ? session.user.email ?? null : null;

  useEffect(() => {
    getMyProfile()
      .then((p) => setName(p?.display_name ?? ''))
      .catch(() => {});
  }, []);

  const [deleting, setDeleting] = useState(false);
  function confirmDelete() {
    Dialog.alert(
      'Delete your account?',
      'This permanently deletes your account and the animals you follow. Orders are kept for our records.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteAccount();
              await clearOnboarded();
              router.replace('/');
            } catch (e) {
              setDeleting(false);
              Dialog.alert('Could not delete your account', e instanceof Error ? e.message : 'Unknown error');
            }
          },
        },
      ],
    );
  }

  async function save() {
    const check = validateDisplayName(name);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateDisplayName(check.name);
      router.back();
    } catch (e) {
      Dialog.alert('Could not save', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      ref={kb.scrollRef}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 + kb.pad }}
    >
      <SettingsHeader title="Edit profile" />
      <View style={styles.body}>
        <Input
          {...kb.field('name')}
          label="Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError(null);
          }}
          error={error}
          autoCapitalize="words"
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <Button label="Save" onPress={save} loading={saving} style={{ marginTop: 20 }} />

        <View style={styles.emailBox}>
          <Text style={styles.emailLabel}>Email</Text>
          {email ? (
            <Text style={styles.email}>{email}</Text>
          ) : (
            <>
              <Text style={styles.emailHint}>Add an email so you can sign back in on another phone.</Text>
              <Button label="Add email" variant="outlineDark" onPress={() => router.push('/sign-in?mode=link')} style={{ marginTop: 10 }} />
            </>
          )}
        </View>

        <Text style={[styles.delete, deleting && { opacity: 0.5 }]} onPress={deleting ? undefined : confirmDelete}>
          {deleting ? 'Deleting…' : 'Delete account'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 22, paddingTop: 18 },
  emailBox: { marginTop: 28, borderRadius: radius.lg, backgroundColor: colors.card, padding: 16 },
  emailLabel: { fontFamily: font.extrabold, fontSize: 12.5, color: colors.muted },
  email: { fontFamily: font.black, fontSize: 15.5, color: colors.ink, marginTop: 4 },
  delete: { textAlign: 'center', fontFamily: font.extrabold, fontSize: 14, color: colors.terracotta, marginTop: 34, paddingVertical: 6 },
  emailHint: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft, marginTop: 4, lineHeight: 20 },
});
