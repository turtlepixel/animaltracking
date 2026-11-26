import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/haptics';
import { Icon, type IconName } from '@/components/Icon';
import { colors, font, radius } from '@/theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  cards: { label: 'Cards', icon: 'cards' },
  atlas: { label: 'Atlas', icon: 'globe' },
  shop: { label: 'Shop', icon: 'bag' },
  me: { label: 'Me', icon: 'user' },
};

/**
 * Cards · Atlas · (Scan) · Shop · Me. Scan isn't a screen: the raised centre
 * button opens the scanner over whichever tab you're on.
 */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const tab = (route: (typeof state.routes)[number], i: number) => {
    const focused = state.index === i;
    const color = focused ? colors.primary : colors.faint;
    const meta = TABS[route.name];
    const onPress = () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
    };
    return (
      <Pressable key={route.key} style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
        <Icon name={meta?.icon ?? 'dot'} size={22} color={color} />
        <Text style={[styles.label, { color, fontFamily: focused ? font.black : font.extrabold }]}>{meta?.label ?? route.name}</Text>
      </Pressable>
    );
  };

  const half = Math.ceil(state.routes.length / 2);
  return (
    <View style={[styles.bar, { bottom: insets.bottom + 8 }]}>
      {state.routes.slice(0, half).map((r, i) => tab(r, i))}
      <View style={styles.item}>
        <Pressable
          style={({ pressed }) => [styles.scan, pressed && { transform: [{ scale: 0.94 }] }]}
          onPress={() => {
            haptic('light');
            router.push('/scan');
          }}
          accessibilityRole="button"
          accessibilityLabel="Scan a code"
        >
          <Icon name="scan" size={26} color={colors.onDark} />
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
      <Tabs.Screen name="me" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingVertical: 10,
    paddingHorizontal: 8,
    // The Scan button rises above the bar; Android clips overflow unless told not to.
    overflow: 'visible',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(27,42,65,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  item: { alignItems: 'center', gap: 3, flex: 1, overflow: 'visible' },
  label: { fontSize: 10.5, fontFamily: font.extrabold },
  scan: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginTop: -34,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});
