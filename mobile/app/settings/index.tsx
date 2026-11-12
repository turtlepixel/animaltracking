import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signOut } from '@/api';
import { useAuth } from '@/auth';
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
  // Anonymous users have no way back to their account after signing out, so
  // the button is hidden until they've linked a real identity.
  const canSignOut = !!session && !session.user.is_anonymous;

  const storeUrl = STORE_URL;
  const open = (url: string) => Linking.openURL(url).catch(() => Dialog.alert('Could not open link', url));

  async function logOut() {
    try {
      await signOut();
      router.replace('/');
    } catch (e) {
      Dialog.alert('Could not log out', e instanceof Error ? e.message : 'Unknown error');
    }
  }

  return (
    <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <SettingsHeader title="Settings" />
      <View style={styles.body}>
        <SettingsSection title="Account">
          <SettingsRow label="Edit profile" onPress={() => router.push('/settings/profile')} />
          <SettingsRow
            label="Hide inactive animals"
            detail="Tracking settings"
            right={<Toggle on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} label="Hide inactive animals" />}
          />
          <SettingsRow label="Notifications" onPress={() => router.push('/settings/notifications')} />
          <SettingsRow
            label="Measuring units"
            right={
              <View style={styles.seg}>
                {(['metric', 'imperial'] as Units[]).map((u) => (
                  <Pressable key={u} style={[styles.segItem, units === u && styles.segOn]} onPress={() => setUnits(u)}>
                    <Text style={[styles.segText, units === u && styles.segTextOn]}>{u === 'metric' ? 'Metric' : 'Imperial'}</Text>
                  </Pressable>
                ))}
              </View>
            }
          />
          <SettingsRow label="About us" onPress={() => open(ABOUT_URL)} last />
        </SettingsSection>

        <SettingsSection title="Helpful links">
          <SettingsRow label="Store locator" onPress={() => router.push('/stores')} />
          <SettingsRow label="Invite friends" detail="Have an invite code? Enter it here" onPress={() => router.push('/invite')} />
          <SettingsRow label="Contact us" onPress={() => open(`mailto:${SUPPORT_EMAIL}`)} />
          {storeUrl ? <SettingsRow label="Rate us" onPress={() => open(storeUrl)} /> : null}
          <SettingsRow label="Report a bug" onPress={() => open(`mailto:${SUPPORT_EMAIL}?subject=Bug%20report`)} />
          <SettingsRow label="Terms of service" onPress={() => open(TERMS_URL)} />
          <SettingsRow label="Privacy policy" onPress={() => open(PRIVACY_URL)} last />
        </SettingsSection>

        {canSignOut ? (
          <Pressable style={styles.logout} onPress={logOut}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  body: { paddingHorizontal: 22 },
  seg: { flexDirection: 'row', backgroundColor: 'rgba(27,42,65,0.08)', borderRadius: radius.pill, padding: 3 },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.primary },
  segText: { fontFamily: font.extrabold, fontSize: 12, color: colors.inkSoft },
  segTextOn: { color: colors.onDark },
  logout: { marginTop: 26, height: 52, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.terracotta, alignItems: 'center', justifyContent: 'center' },
  logoutText: { fontFamily: font.black, fontSize: 15, color: colors.terracotta },
});
