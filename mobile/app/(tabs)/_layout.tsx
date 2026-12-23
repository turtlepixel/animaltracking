import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/haptics';
import { Icon, type IconName } from '@/components/Icon';
import { card, colors, font, line } from '@/theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  cards: { label: 'Cards', icon: 'cards' },
  atlas: { label: 'Atlas', icon: 'globe' },
  shop: { label: 'Shop', icon: 'bag' },
  ranger: { label: 'Ranger', icon: 'shield' },
};

/**
 * Cards · Atlas · (Scan) · Shop · Me. Scan isn't a screen: the raised centre
 * button opens the scanner over whichever tab you're on.
 */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const tab = (route: (typeof state.routes)[number], i: number) => {
    const focused = state.index === i;
    const color = focused ? colors.primaryDark : colors.muted;
    const meta = TABS[route.name];
    const onPress = () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
    };
    return (
      <Pressable key={route.key} style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
        <Icon name={meta?.icon ?? 'dot'} size={24} color={color} />
        <Text style={[styles.label, { color }]}>{meta?.label ?? route.name}</Text>
        <View style={[styles.underline, focused && { backgroundColor: colors.primary }]} />
      </Pressable>
    );
  };

  const half = Math.ceil(state.routes.length / 2);
  return (
    <View style={[styles.bar, { bottom: insets.bottom + 8 }]}>
      {state.routes.slice(0, half).map((r, i) => tab(r, i))}
      <View style={styles.item}>
        <Pressable
          onPress={() => {
            haptic('light');
            router.push('/scan');
          }}
          accessibilityRole="button"
          accessibilityLabel="Scan a code"
        >
          {({ pressed }) => (
            <View style={[styles.scanRing, pressed && { transform: [{ scale: 0.95 }] }]}>
              <View style={styles.scanEdge}>
                <View style={styles.scan}>
                  <Icon name="scan" size={26} color={colors.onDark} />
                  <Text style={styles.scanLabel}>Scan</Text>
                </View>
              </View>
            </View>
          )}
        </Pressable>
      </View>
      {state.routes.slice(half).map((r, i) => tab(r, i + half))}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs initialRouteName="cards" tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="cards" />
      <Tabs.Screen name="atlas" />
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="ranger" />
    </Tabs>
  );
}

const SCAN = 68;

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderRadius: 30,
    paddingTop: 10,
    paddingBottom: 6,
    paddingHorizontal: 6,
    // The Scan button rises above the bar; Android clips overflow unless told not to.
    overflow: 'visible',
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: line,
    shadowColor: card.frameInk.common,
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  item: { alignItems: 'center', gap: 2, flex: 1, overflow: 'visible' },
  label: { fontSize: 12, fontFamily: font.extrabold },
  underline: { width: 26, height: 3, borderRadius: 2, marginTop: 3, backgroundColor: 'transparent' },
  // A cream ring separates the raised button from the bar beneath it.
  scanRing: { marginTop: -40, padding: 5, borderRadius: (SCAN + 10) / 2, backgroundColor: colors.cream },
  scanEdge: { width: SCAN, height: SCAN + 4, borderRadius: SCAN / 2, backgroundColor: colors.primaryDark },
  scan: {
    width: SCAN,
    height: SCAN,
    borderRadius: SCAN / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanLabel: { fontFamily: font.display, fontSize: 13, color: colors.onDark, marginTop: -1 },
});
