import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteAccount, getMyProfile, updateDisplayName } from '@/api';
import { useAuth } from '@/auth';
import { clearOnboarded } from '@/onboarding';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { SettingsHeader } from '@/components/SettingsList';
import { useKeyboardPadding } from '@/keyboard';
import { validateDisplayName } from '@/profile';
import { Dialog } from '@/dialog';
import { colors, font, line } from '@/theme';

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
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(name.trim() || 'E').charAt(0).toUpperCase()}</Text>
        </View>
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
        <Button label="Save" onPress={save} loading={saving} />

        <View style={styles.edge}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Icon name="mail" size={22} color={colors.ink} />
              <Text style={styles.cardTitle}>Email</Text>
            </View>
            {email ? (
              <Text style={styles.email}>{email}</Text>
            ) : (
              <>
                <Text style={styles.cardText}>Add an email so you can sign back in on another phone. Until then, this collection lives only on this phone.</Text>
                <Button label="Add email" variant="secondary" onPress={() => router.push('/sign-in?mode=link')} />
              </>
            )}
          </View>
        </View>

        {/* Danger zone */}
        <View style={styles.danger}>
          <View style={styles.cardHead}>
            <Icon name="trash" size={22} color={colors.terracotta} />
            <Text style={[styles.cardTitle, { color: colors.terracotta }]}>Delete account</Text>
          </View>
          <Text style={styles.cardText}>Permanently deletes your account and the animals you follow. Orders are kept for our records.</Text>
          <Button label={deleting ? 'Deleting…' : 'Delete my account'} variant="danger" disabled={deleting} onPress={confirmDelete} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 18, paddingTop: 10, gap: 18 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignSelf: 'center',
    backgroundColor: colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: font.display, fontSize: 38, color: colors.onDark },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3, marginTop: 10 },
  card: { borderRadius: 24, borderWidth: 1.5, borderColor: line, backgroundColor: colors.card, padding: 18, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  cardText: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colors.inkSoft },
  email: { fontFamily: font.title, fontSize: 17, color: colors.ink },
  danger: { borderRadius: 24, borderWidth: 2, borderColor: colors.primaryTint, backgroundColor: colors.card, padding: 18, gap: 12, marginTop: 10 },
});
