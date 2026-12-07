import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMyAnimals, getMyProfile, signOut, type MyProfile } from '@/api';
import { useAuth } from '@/auth';
import { clearOnboarded } from '@/onboarding';
import { Icon } from '@/components/Icon';
import { SettingsHeader, SettingsRow, SettingsSection } from '@/components/SettingsList';
import { Toggle } from '@/components/Toggle';
import { ABOUT_URL, PRIVACY_URL, STORE_URL, SUPPORT_EMAIL, TERMS_URL } from '@/config';
import { usePrefs } from '@/prefs';
import { Dialog } from '@/dialog';
import { colors, font } from '@/theme';
import type { Adoption } from '@/types';
import type { Units } from '@/units';

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { hideInactive, setHideInactive, units, setUnits } = usePrefs();
  const isGuest = !session || !!session.user.is_anonymous;
  const email = !isGuest ? session?.user.email ?? null : null;
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [animals, setAnimals] = useState<Adoption[]>([]); // newest first
  const [signingOut, setSigningOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyProfile()
        .then((p) => active && setProfile(p))
        .catch(() => {});
      getMyAnimals()
        .then((r) => active && setAnimals(r))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const animalCount = animals.length;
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

  const version = Constants.expoConfig?.version;

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <SettingsHeader title="Settings" />
      <View style={styles.body}>
        {/* Who you are and whether your collection is saved. Saving lives on Ranger;
            here it's just shown, and Edit profile can add an email. */}
        <SettingsSection title="Account">
          <SettingsRow
            icon="user"
            label={profile?.display_name?.trim() || 'Explorer'}
            detail={email ?? 'Guest account, not saved yet'}
            onPress={() => router.push('/settings/profile')}
            last
          />
        </SettingsSection>

        <SettingsSection title="Preferences">
          <SettingsRow icon="bell" label="Alerts" detail="Animal updates and new drops" onPress={() => router.push('/settings/notifications')} />
          <SettingsRow
            icon="ruler"
            label="Distances"
            right={
              <View style={styles.seg}>
                {(['metric', 'imperial'] as Units[]).map((u) => (
                  <Pressable
                    key={u}
                    style={[styles.segItem, units === u && styles.segOn]}
                    onPress={() => setUnits(u)}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityState={{ selected: units === u }}
                  >
                    <Text style={[styles.segText, units === u && styles.segTextOn]}>{u === 'metric' ? 'km' : 'miles'}</Text>
                  </Pressable>
                ))}
              </View>
            }
          />
          <SettingsRow
            icon="eye"
            label="Hide inactive animals"
            detail="Animals whose tags stopped sending"
            right={<Toggle on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} label="Hide inactive animals" />}
            last
          />
        </SettingsSection>

        <SettingsSection title="Help and info">
          <SettingsRow icon="mail" label="Contact us" onPress={() => open(`mailto:${SUPPORT_EMAIL}`)} />
          <SettingsRow icon="bug" label="Report a bug" onPress={() => open(`mailto:${SUPPORT_EMAIL}?subject=Bug%20report`)} />
          <SettingsRow icon="info" label="About us" onPress={() => open(ABOUT_URL)} />
          {storeUrl ? <SettingsRow icon="star" label="Rate the app" onPress={() => open(storeUrl)} /> : null}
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
  body: { paddingHorizontal: 18, paddingTop: 10 },
  seg: { flexDirection: 'row', backgroundColor: colors.tan, borderRadius: 999, padding: 3 },
  segItem: { paddingHorizontal: 14, height: 34, borderRadius: 999, justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontFamily: font.title, fontSize: 15, color: colors.inkSoft },
  segTextOn: { color: colors.onDark },
  logout: { flexDirection: 'row', gap: 8, marginTop: 28, height: 52, alignItems: 'center', justifyContent: 'center' },
  logoutText: { fontFamily: font.display, fontSize: 17, color: colors.terracotta },
  version: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted, textAlign: 'center', marginTop: 4 },
});
