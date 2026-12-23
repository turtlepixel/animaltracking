import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { WelcomeBackdrop } from '@/components/art/WelcomeBackdrop';
import { LogoMark } from '@/components/art/LogoMark';
import { getMyAnimals } from '@/api';
import { useAuth } from '@/auth';
import { markOnboarded, readOnboarded, startRoute } from '@/onboarding';
import { colors, font, habitat } from '@/theme';

/**
 * First launch shows the welcome; after that the app opens on the Cards tab.
 * Installs from before the flag existed skip it once they own animals.
 */
export default function Start() {
  const { loading } = useAuth();
  const [route, setRoute] = useState<'checking' | 'welcome' | 'cards'>('checking');

  useEffect(() => {
    if (loading) return;
    let active = true;
    (async () => {
      const onboarded = await readOnboarded();
      const hasAnimals = onboarded ? false : (await getMyAnimals().catch(() => [])).length > 0;
      if (active) setRoute(startRoute({ onboarded, hasAnimals }));
    })();
    return () => {
      active = false;
    };
  }, [loading]);

  if (route === 'cards') return <Redirect href="/cards" />;
  if (route === 'checking') return <View style={[styles.fill, { backgroundColor: colors.cream }]} />;
  return <Welcome />;
}

const REASONS: { icon: IconName; text: string; tint: string; ink: string }[] = [
  { icon: 'route', text: 'Real GPS journeys', tint: habitat.ocean.tint, ink: habitat.ocean.ink },
  { icon: 'cards', text: 'Collect their cards', tint: habitat.savanna.tint, ink: habitat.savanna.ink },
  { icon: 'leaf', text: 'Help protect them', tint: habitat.forest.tint, ink: habitat.forest.ink },
];

function Welcome() {
  const insets = useSafeAreaInsets();
  // Any way out of the welcome counts as having seen it.
  const go = (fn: () => void) => () => {
    markOnboarded();
    fn();
  };
  return (
    <View style={styles.fill}>
      {/* The painted scene fills the top; the panel rises over its lower edge. */}
      <View style={styles.art}>
        <WelcomeBackdrop />
        <View style={[styles.brand, { top: insets.top + 14 }]}>
          <LogoMark size={28} />
          <Text style={styles.brandText}>Wanderwild</Text>
        </View>
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.h1}>Follow a real wild animal</Text>
        <Text style={styles.sub}>Every Wanderwild keepsake unlocks a living, satellite-tracked animal. Watch its journey and collect its card.</Text>
        <View style={styles.reasons}>
          {REASONS.map((r) => (
            <View key={r.text} style={[styles.reason, { backgroundColor: r.tint }]}>
              <Icon name={r.icon} size={20} color={r.ink} />
              <Text style={[styles.reasonText, { color: r.ink }]}>{r.text}</Text>
            </View>
          ))}
        </View>
        <View style={{ gap: 10, marginTop: 18 }}>
          <Button label="Scan your keepsake" onPress={go(() => router.push('/scan'))} />
          <Button label="Type the code instead" variant="secondary" onPress={go(() => router.push('/claim'))} />
        </View>
        <View style={styles.links}>
          <Text style={styles.link} onPress={go(() => router.replace('/cards'))} accessibilityRole="button">
            Look around first
          </Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.link} onPress={go(() => router.push('/sign-in?mode=sign-in'))} accessibilityRole="button">
            I have an account
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  art: { flex: 1, minHeight: 130, backgroundColor: colors.night3, overflow: 'hidden' },
  brand: {
    position: 'absolute',
    left: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 14,
    height: 44,
  },
  brandText: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  panel: { marginTop: -30, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: colors.cream, paddingHorizontal: 18, paddingTop: 26 },
  h1: { fontFamily: font.display, fontSize: 34, lineHeight: 38, color: colors.ink },
  sub: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft, marginTop: 8 },
  reasons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  reason: { flex: 1, alignItems: 'center', gap: 6, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6 },
  reasonText: { fontFamily: font.title, fontSize: 13, lineHeight: 16, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 8 },
  link: { fontFamily: font.extrabold, fontSize: 15, color: colors.inkSoft, paddingVertical: 12 },
  dot: { fontFamily: font.extrabold, fontSize: 15, color: colors.faint },
});
