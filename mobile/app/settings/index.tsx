import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals, getMyProfile, signOut } from '@/api';
import { useAuth } from '@/auth';
import { clearOnboarded } from '@/onboarding';
import { Icon } from '@/components/Icon';
import { SettingsHeader, SettingsRow, SettingsSection } from '@/components/SettingsList';
import { Toggle } from '@/components/Toggle';
import { ABOUT_URL, PRIVACY_URL, STORE_URL, SUPPORT_EMAIL, TERMS_URL } from '@/config';
import { usePrefs } from '@/prefs';
import { Dialog } from '@/dialog';
import { colors, font, radius } from '@/theme';
import type { Units } from '@/units';

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { hideInactive, setHideInactive, units, setUnits } = usePrefs();
  const isGuest = !session || !!session.user.is_anonymous;
  const email = !isGuest ? session?.user.email ?? null : null;
  const [name, setName] = useState('');
  const [animalCount, setAnimalCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyProfile()
        .then((p) => active && setName(p?.display_name?.trim() ?? ''))
        .catch(() => {});
      getMyAnimals()
        .then((r) => active && setAnimalCount(r.length))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const storeUrl = STORE_URL;
  const open = (url: string) => Linking.openURL(url).catch(() => Dialog.alert('Could not open link', url));

  async function doSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      await clearOnboarded();
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
    } catch (e) {
      setSigningOut(false);
      Dialog.alert('Could not sign out', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  // A guest has no way back into their account once signed out, so warn first
  // and offer to save the collection instead.
  function confirmSignOut() {
    if (!isGuest) return doSignOut();
    const lose =
      animalCount > 0
        ? `You're using a guest account. If you sign out now, your ${animalCount} animal${animalCount === 1 ? '' : 's'} can't be recovered.`
        : "You're using a guest account. Anything you collect on it can't be recovered after signing out.";
    Dialog.alert('Sign out of a guest account?', `${lose} Add an email first to keep them.`, [
      { text: 'Save my collection', onPress: () => router.push('/sign-in?mode=link') },
      { text: 'Sign out anyway', style: 'destructive', onPress: doSignOut },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  const initial = (name || 'E').charAt(0).toUpperCase();
  const version = Constants.expoConfig?.version;

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <SettingsHeader title="Settings" />
      <View style={styles.body}>
        {/* Who you are, and whether your collection is safe */}
        <Pressable style={({ pressed }) => [styles.account, pressed && { opacity: 0.85 }]} onPress={() => router.push('/settings/profile')}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.accountName} numberOfLines={1}>
              {name || 'Explorer'}
            </Text>
            <Text style={styles.accountSub} numberOfLines={1}>
              {email ?? 'Guest account, not saved yet'}
            </Text>
          </View>
          <Icon name="chevron" size={18} color={colors.faint} />
        </Pressable>
        {isGuest ? (
          <Pressable style={({ pressed }) => [styles.save, pressed && { opacity: 0.9 }]} onPress={() => router.push('/sign-in?mode=link')}>
            <Icon name="shield" size={20} color={colors.onDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.saveTitle}>Save your collection</Text>
              <Text style={styles.saveSub}>Add an email to keep your animals if you change phones.</Text>
            </View>
            <Icon name="chevron" size={18} color={colors.onDark} />
          </Pressable>
        ) : null}

        <SettingsSection title="Preferences">
          <SettingsRow icon="bell" label="Notifications" detail="Animal updates and new drops" onPress={() => router.push('/settings/notifications')} />
          <SettingsRow
            icon="ruler"
            label="Units"
            right={
              <View style={styles.seg}>
                {(['metric', 'imperial'] as Units[]).map((u) => (
                  <Pressable key={u} style={[styles.segItem, units === u && styles.segOn]} onPress={() => setUnits(u)} hitSlop={4}>
                    <Text style={[styles.segText, units === u && styles.segTextOn]}>{u === 'metric' ? 'km' : 'miles'}</Text>
                  </Pressable>
                ))}
              </View>
            }
          />
          <SettingsRow
            icon="eye"
            label="Hide inactive animals"
            detail="Hide animals whose tags stopped sending"
            right={<Toggle on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} label="Hide inactive animals" />}
            last
          />
        </SettingsSection>

        <SettingsSection title="Wanderwild">
          <SettingsRow icon="pin" label="Find a store" onPress={() => router.push('/stores')} />
          <SettingsRow icon="gift" label="Invite friends" detail="Or enter a friend's invite code" onPress={() => router.push('/invite')} />
          {storeUrl ? <SettingsRow icon="star" label="Rate the app" onPress={() => open(storeUrl)} /> : null}
          <SettingsRow icon="info" label="About us" onPress={() => open(ABOUT_URL)} last />
        </SettingsSection>

        <SettingsSection title="Help">
          <SettingsRow icon="mail" label="Contact us" onPress={() => open(`mailto:${SUPPORT_EMAIL}`)} />
          <SettingsRow icon="bug" label="Report a bug" onPress={() => open(`mailto:${SUPPORT_EMAIL}?subject=Bug%20report`)} last />
        </SettingsSection>

        <SettingsSection title="Legal">
          <SettingsRow icon="doc" label="Terms of service" onPress={() => open(TERMS_URL)} />
          <SettingsRow icon="shield" label="Privacy policy" onPress={() => open(PRIVACY_URL)} last />
        </SettingsSection>

        <Pressable
          style={({ pressed }) => [styles.logout, (pressed || signingOut) && { opacity: 0.6 }]}
          onPress={confirmSignOut}
          disabled={signingOut}
        >
          <Icon name="logout" size={18} color={colors.terracotta} />
          <Text style={styles.logoutText}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
        </Pressable>

        {version ? <Text style={styles.version}>Wanderwild {version}</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 22 },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.08)',
    padding: 16,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.display, fontSize: 22, color: colors.onDark },
  accountName: { fontFamily: font.black, fontSize: 17, color: colors.ink },
  accountSub: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  save: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, backgroundColor: colors.primary, padding: 16, marginTop: 10 },
  saveTitle: { fontFamily: font.black, fontSize: 15, color: colors.onDark },
  saveSub: { fontFamily: font.bold, fontSize: 12, color: colors.onDark, marginTop: 2, lineHeight: 17 },
  seg: { flexDirection: 'row', backgroundColor: 'rgba(27,42,65,0.08)', borderRadius: radius.pill, padding: 3 },
  segItem: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.primary },
  segText: { fontFamily: font.extrabold, fontSize: 12.5, color: colors.inkSoft },
  segTextOn: { color: colors.onDark },
  logout: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
    height: 52,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { fontFamily: font.black, fontSize: 15, color: colors.terracotta },
  version: { fontFamily: font.bold, fontSize: 12, color: colors.faint, textAlign: 'center', marginTop: 16 },
});
