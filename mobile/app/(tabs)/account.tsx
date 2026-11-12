import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { devResetMe, getMyAnimals, getMyProfile, getMyReferrals, type MyProfile } from '@/api';
import { useAuth } from '@/auth';
import { ReferralCard } from '@/components/ReferralCard';
import { usePrefs } from '@/prefs';
import { joinedLabel } from '@/profile';
import { colors, font, layout, radius } from '@/theme';
import type { Adoption, ReferralStatus } from '@/types';
import { formatDistance } from '@/units';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const { session } = useAuth();
  const isGuest = !!session && !!session.user.is_anonymous;
  const [adoptions, setAdoptions] = useState<Adoption[]>([]);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [resetting, setResetting] = useState(false);
  const [referrals, setReferrals] = useState<ReferralStatus | null>(null);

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
      getMyProfile()
        .then((p) => active && setProfile(p))
        .catch(() => {});
      // Hidden until migration 0012 is applied (the RPC fails before then).
      getMyReferrals()
        .then((r) => active && setReferrals(r))
        .catch(() => active && setReferrals(null));
      return () => {
        active = false;
      };
    }, []),
  );

  const kmWatched = adoptions.reduce((sum, a) => sum + (a.animal?.total_km ?? 0), 0);
  const donated = adoptions.length * 5; // placeholder until the conservation ledger is wired

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <Pressable style={styles.iconBtn} onPress={() => router.push('/scan')} accessibilityLabel="Scan a code">
            <Svg width={20} height={20} viewBox="0 0 20 20">
              <Path
                d="M2 7V3.5A1.5 1.5 0 013.5 2H7M13 2h3.5A1.5 1.5 0 0118 3.5V7M18 13v3.5a1.5 1.5 0 01-1.5 1.5H13M7 18H3.5A1.5 1.5 0 012 16.5V13M5.5 10h9"
                fill="none"
                stroke={colors.onDark}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => router.push('/settings')} accessibilityLabel="Settings">
            <Svg width={22} height={22} viewBox="0 0 22 22">
              <Circle cx={11} cy={11} r={3.2} fill="none" stroke={colors.onDark} strokeWidth={2} />
              <Path
                d="M11 2v2.5M11 17.5V20M2 11h2.5M17.5 11H20M4.6 4.6l1.8 1.8M15.6 15.6l1.8 1.8M4.6 17.4l1.8-1.8M15.6 6.4l1.8-1.8"
                stroke={colors.onDark}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {profile?.display_name?.trim() || 'Explorer'}
        </Text>
        {profile?.created_at ? <Text style={styles.meta}>{joinedLabel(profile.created_at)}</Text> : null}
        <Text style={styles.tracking}>{adoptions.length} Tracking</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + layout.tabBarSpace, gap: 12 }}>
        <View style={styles.impact}>
          <Text style={styles.impactLabel}>YOUR CONSERVATION IMPACT</Text>
          <View style={styles.impactRow}>
            <Stat value={`€${donated}`} label="donated" />
            <Stat value={String(adoptions.length)} label="animals followed" />
            <Stat value={formatDistance(kmWatched, units)} label="watched" />
          </View>
        </View>

        {isGuest ? (
          <Pressable style={styles.saveCard} onPress={() => router.push('/sign-in')}>
            <View style={{ flex: 1 }}>
              <Text style={styles.saveTitle}>Save your collection</Text>
              <Text style={styles.saveSub}>Add your email to keep your animals if you change phones.</Text>
            </View>
            <Text style={styles.saveChev}>›</Text>
          </Pressable>
        ) : null}

        {referrals ? <ReferralCard status={referrals} /> : null}

        <Pressable style={styles.storeCard} onPress={() => router.push('/stores')}>
          <View style={{ flex: 1 }}>
            <Text style={styles.storeTitle}>Find a store near you</Text>
            <Text style={styles.storeSub}>See Wanderwild keepsakes in person.</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <View style={styles.menu}>
          <MenuItem label="My animals" sub={adoptions.length > 0 ? `${adoptions.length} following` : 'None yet — scan a code'} onPress={() => router.push('/my-animals')} />
          <MenuItem label="My orders" onPress={() => router.push('/orders')} last />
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

function MenuItem({ label, sub, last, onPress }: { label: string; sub?: string; last?: boolean; onPress?: () => void }) {
  return (
    <Pressable style={[styles.menuItem, !last && styles.menuDivider]} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuText}>{label}</Text>
        {sub ? <Text style={styles.menuSub}>{sub}</Text> : null}
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: { backgroundColor: colors.night, paddingHorizontal: 22, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(247,242,231,0.12)', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.display, fontSize: 34, color: colors.onDark, textAlign: 'center', marginTop: -36, paddingHorizontal: 44 },
  meta: { fontFamily: font.bold, fontSize: 13.5, color: colors.onDarkSoft, marginTop: 4, textAlign: 'center' },
  tracking: { fontFamily: font.black, fontSize: 15, color: colors.onDark, marginTop: 2, textAlign: 'center' },
  impact: { borderRadius: radius.lg, backgroundColor: colors.forest, padding: 20 },
  impactLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.5, color: colors.onDarkFaint },
  impactRow: { flexDirection: 'row', gap: 22, marginTop: 12 },
  statValue: { fontFamily: font.black, fontSize: 24, color: colors.onDark },
  statLabel: { fontFamily: font.bold, fontSize: 11, color: colors.onDarkFaint },
  saveCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, backgroundColor: colors.primary, padding: 18 },
  saveTitle: { fontFamily: font.black, fontSize: 16, color: colors.onDark },
  saveSub: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDarkSoft, marginTop: 3, lineHeight: 18 },
  saveChev: { fontFamily: font.bold, fontSize: 24, color: colors.onDark },
  storeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', padding: 18 },
  storeTitle: { fontFamily: font.black, fontSize: 15.5, color: colors.ink },
  storeSub: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  menu: { borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.08)', overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 17 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: 'rgba(34,48,30,0.08)' },
  menuText: { fontFamily: font.extrabold, fontSize: 14.5, color: colors.ink },
  menuSub: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 2 },
  chev: { fontFamily: font.bold, fontSize: 22, color: colors.faint },
  devBox: { borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(34,48,30,0.25)', backgroundColor: 'rgba(46,93,67,0.06)', padding: 16, gap: 10, marginTop: 4 },
  devLabel: { fontFamily: font.black, fontSize: 10.5, letterSpacing: 1.2, color: colors.muted },
  devBtn: { borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(34,48,30,0.12)', paddingVertical: 13, paddingHorizontal: 16 },
  devBtnText: { fontFamily: font.extrabold, fontSize: 14, color: colors.ink },
  devHint: { fontFamily: font.semibold, fontSize: 11.5, color: colors.muted, lineHeight: 17 },
});
