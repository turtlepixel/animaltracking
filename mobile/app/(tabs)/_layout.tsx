import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { colors, font, radius } from '@/theme';

const TAB_LABELS: Record<string, string> = {
  shop: 'Shop',
  home: 'Animals',
  impact: 'Impact',
  account: 'Profile',
};

// Tabs that sit on a dark scene get the night bar; Profile is a light screen.
const DARK_TABS: string[] = []; // one light bar with a coral active tab on every screen

function Icon({ name, color }: { name: string; color: string }) {
  switch (name) {
    case 'shop':
      return (
        <Svg width={22} height={22} viewBox="0 0 20 21">
          <Path d="M3 7h14l-1.5 12h-11z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M6.5 9V5.5a3.5 3.5 0 017 0V9" fill="none" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case 'home':
      // Paw: four toes over a pad.
      return (
        <Svg width={23} height={23} viewBox="0 0 22 22">
          <Ellipse cx={5} cy={9} rx={2.1} ry={2.7} fill={color} />
          <Ellipse cx={9} cy={5} rx={2.1} ry={2.8} fill={color} />
          <Ellipse cx={13.6} cy={5} rx={2.1} ry={2.8} fill={color} />
          <Ellipse cx={17.4} cy={9} rx={2.1} ry={2.7} fill={color} />
          <Path d="M11.2 10.5c-3.2 0-6 3.6-6 6.2 0 2 1.6 2.8 3.2 2.3 1-.3 1.9-.7 2.8-.7s1.8.4 2.8.7c1.6.5 3.2-.3 3.2-2.3 0-2.6-2.8-6.2-6-6.2z" fill={color} />
        </Svg>
      );
    case 'impact':
      // Sun medallion: a ring with rays.
      return (
        <Svg width={23} height={23} viewBox="0 0 22 22">
          <Circle cx={11} cy={11} r={4.6} fill="none" stroke={color} strokeWidth={2} />
          <Circle cx={11} cy={11} r={1.6} fill={color} />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4;
            const x1 = 11 + Math.cos(a) * 7.2;
            const y1 = 11 + Math.sin(a) * 7.2;
            const x2 = 11 + Math.cos(a) * 9.6;
            const y2 = 11 + Math.sin(a) * 9.6;
            return <Path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={color} strokeWidth={2} strokeLinecap="round" />;
          })}
        </Svg>
      );
    default:
      return (
        <Svg width={21} height={22} viewBox="0 0 20 21">
          <Circle cx={10} cy={6.5} r={4} fill="none" stroke={color} strokeWidth={2} />
          <Path d="M2.5 19c1.2-4 4.2-6 7.5-6s6.3 2 7.5 6" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
  }
}

function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const dark = DARK_TABS.includes(state.routes[state.index]?.name ?? '');
  const activeColor = dark ? colors.gold : colors.primary;
  const idleColor = dark ? colors.onDarkFaint : colors.faint;

  return (
    <View
      style={[
        styles.bar,
        { bottom: insets.bottom + 8, backgroundColor: dark ? colors.night2 : colors.card },
        !dark && styles.barLight,
      ]}
    >
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const color = focused ? activeColor : idleColor;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable key={route.key} style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
            <Icon name={route.name} color={color} />
            <Text style={[styles.label, { color, fontFamily: focused ? font.black : font.extrabold }]}>
              {TAB_LABELS[route.name] ?? route.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs initialRouteName="home" tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="home" />
      <Tabs.Screen name="impact" />
      <Tabs.Screen name="account" />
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
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  barLight: { borderWidth: 1, borderColor: 'rgba(27,42,65,0.08)' },
  item: { alignItems: 'center', gap: 3, flex: 1 },
  label: { fontSize: 10.5, fontFamily: font.extrabold },
});
