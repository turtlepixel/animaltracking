import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { devResetMe, getMyAnimals, signOut } from '@/api';
import { useAuth } from '@/auth';
import { colors, font, layout, radius } from '@/theme';
import type { Adoption } from '@/types';

export default function Account() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  // Anonymous users have no way back to their account after signing out, so
  // the button is hidden until they've linked a real identity.
  const canSignOut = !!session && !session.user.is_anonymous;
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [resetting, setResetting] = useState(false);

  async function onReset() {
    setResetting(true);
    try {
      const r = await devResetMe();
      Alert.alert('Collection reset', `Removed ${r.animals_removed} animal(s) and freed ${r.codes_reset} code(s). You can re-scan them now.`);
      setAdoptions([]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      Alert.alert(
        'Reset needs one-time setup',
        `${msg}\n\nRun once in a terminal:\nnpx supabase db query --linked -f supabase/patch_dev_testing.sql`,
      );
    } finally {
      setResetting(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyAnimals()
        .then((r) => active && setAdoptions(r))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const kmWatched = adoptions.reduce((sum, a) => sum + (a.animal?.total_km ?? 0), 0);
  const donated = adoptions.length * 5; // placeholder until the conservation ledger is wired

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>WW</Text>
        </View>
        <View>
          <Text style={styles.name}>Explorer</Text>
          <Text style={styles.since}>Welcome to Wanderwild</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + layout.tabBarSpace, gap: 12 }}>
        <View style={styles.impact}>
          <Text style={styles.impactLabel}>YOUR CONSERVATION IMPACT</Text>
          <View style={styles.impactRow}>
            <Stat value={`€${donated}`} label="donated" />
            <Stat value={String(adoptions.length)} label="animals followed" />
            <Stat value={kmWatched.toLocaleString()} label="km watched" />
          </View>
        </View>

        <Pressable style={styles.row} onPress={() => router.push('/my-animals')}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>My animals</Text>
            <Text style={styles.rowSub}>
              {adoptions.length > 0 ? `${adoptions.length} in your binder` : 'None yet — scan a code'}
            </Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <View style={styles.menu}>
          <MenuItem label="My orders" onPress={() => router.push('/orders')} />
          <MenuItem label="Notifications" />
          <MenuItem label="Shipping address" />
          <MenuItem label="Help & FAQ" last />
        </View>

        {__DEV__ ? (
          <View style={styles.devBox}>
            <Text style={styles.devLabel}>🧪 TESTING (dev builds only)</Text>
            <Pressable style={styles.devBtn} onPress={() => router.push('/reveal?dev=1')}>
              <Text style={styles.devBtnText}>🎲  Reveal an animal (auto-scan a code)</Text>
            </Pressable>
            <Pressable style={[styles.devBtn, resetting && { opacity: 0.5 }]} disabled={resetting} onPress={onReset}>
              <Text style={styles.devBtnText}>♻️  {resetting ? 'Resetting…' : 'Reset my collection'}</Text>
            </Pressable>
            <Text style={styles.devHint}>Reveal auto-scans the real test codes (no typing). Reset recycles used codes so you can go again.</Text>
          </View>
        ) : null}

        {canSignOut ? (
          <Text
            style={styles.signout}
            onPress={async () => {
              try {
                await signOut();
                router.replace('/');
              } catch (e) {
                Alert.alert('Could not sign out', e instanceof Error ? e.message : 'Unknown error');
              }
            }}
          >
            Sign out
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function MenuItem({ label, last, onPress }: { label: string; last?: boolean; onPress?: () => void }) {
  return (
    <Pressable style={[styles.menuItem, !last && styles.menuDivider]} onPress={onPress}>
      <Text style={styles.menuText}>{label}</Text>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 22 },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.black, fontSize: 20, color: colors.onDark },
  name: { fontFamily: font.black, fontSize: 24, color: colors.ink },
  since: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted },
  impact: { borderRadius: radius.lg, backgroundColor: colors.forest, padding: 20 },
  impactLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.5, color: '#B9C4AD' },
  impactRow: { flexDirection: 'row', gap: 22, marginTop: 12 },
  statValue: { fontFamily: font.black, fontSize: 26, color: '#F7F2E7' },
  statLabel: { fontFamily: font.bold, fontSize: 11, color: '#B9C4AD' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(34,48,30,0.08)',
    padding: 17,
  },
  rowTitle: { fontFamily: font.black, fontSize: 14.5, color: colors.ink },
  rowSub: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 2 },
  chev: { fontFamily: font.bold, fontSize: 22, color: colors.faint },
  menu: { borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 17 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(34,48,30,0.08)' },
  menuText: { fontFamily: font.extrabold, fontSize: 14, color: colors.ink },
  signout: { textAlign: 'center', fontFamily: font.extrabold, fontSize: 13, color: colors.terracotta, marginTop: 8 },
  devBox: { borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(34,48,30,0.25)', backgroundColor: 'rgba(46,93,67,0.06)', padding: 16, gap: 10, marginTop: 4 },
  devLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.2, color: colors.muted },
  devBtn: { borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.12)', paddingVertical: 13, paddingHorizontal: 16 },
  devBtnText: { fontFamily: font.extrabold, fontSize: 14, color: colors.ink },
  devHint: { fontFamily: font.semibold, fontSize: 11.5, color: colors.muted, lineHeight: 17 },
});
