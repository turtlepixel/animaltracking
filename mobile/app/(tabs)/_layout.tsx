import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { colors, font } from '@/theme';

const TAB_LABELS: Record<string, string> = {
  home: 'Home',
  binder: 'Binder',
  shop: 'Shop',
  account: 'Me',
};

function Icon({ name, color }: { name: string; color: string }) {
  switch (name) {
    case 'home':
      return (
        <Svg width={22} height={22} viewBox="0 0 21 21">
          <Circle cx={10.5} cy={10.5} r={8.5} fill="none" stroke={color} strokeWidth={2} />
          <Ellipse cx={10.5} cy={10.5} rx={4} ry={8.5} fill="none" stroke={color} strokeWidth={1.5} />
          <Path d="M2.4 10.5h16.2" stroke={color} strokeWidth={1.5} />
        </Svg>
      );
    case 'binder':
      return (
        <Svg width={21} height={21} viewBox="0 0 21 21">
          <Rect x={1.5} y={1.5} width={7.5} height={7.5} rx={2} fill={color} />
          <Rect x={12} y={1.5} width={7.5} height={7.5} rx={2} fill={color} />
          <Rect x={1.5} y={12} width={7.5} height={7.5} rx={2} fill={color} />
          <Rect x={12} y={12} width={7.5} height={7.5} rx={2} fill={color} />
        </Svg>
      );
    case 'shop':
      return (
        <Svg width={21} height={22} viewBox="0 0 20 21">
          <Path d="M3 7h14l-1.5 12h-11z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M6.5 9V5.5a3.5 3.5 0 017 0V9" fill="none" stroke={color} strokeWidth={2} />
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
  const dark = ['home', 'shop'].includes(state.routes[state.index]?.name ?? '');
  const activeColor = dark ? colors.sand : colors.primary;
  const idleColor = dark ? '#6E8272' : colors.faint;
  const bg = dark ? colors.night : colors.cream;

  return (
    <View style={[styles.bar, { backgroundColor: bg, paddingBottom: insets.bottom + 10 }]}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const color = focused ? activeColor : idleColor;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        // Insert the floating scan button between binder and shop.
        const scanButton =
          route.name === 'shop' ? (
            <Pressable key="scan" style={styles.scanBtn} onPress={() => router.push('/scan')}>
              <View style={styles.scanFab}>
                <Svg width={20} height={20} viewBox="0 0 18 18">
                  <Rect x={1} y={1} width={6} height={6} rx={1.5} fill="none" stroke={colors.onDark} strokeWidth={2} />
                  <Rect x={11} y={1} width={6} height={6} rx={1.5} fill="none" stroke={colors.onDark} strokeWidth={2} />
                  <Rect x={1} y={11} width={6} height={6} rx={1.5} fill="none" stroke={colors.onDark} strokeWidth={2} />
                  <Rect x={11} y={11} width={6} height={6} rx={1.5} fill={colors.onDark} />
                </Svg>
              </View>
              <Text style={[styles.label, { color: dark ? colors.sand : colors.primary }]}>Scan</Text>
            </Pressable>
          ) : null;

        return (
          <React.Fragment key={route.key}>
            {scanButton}
            <Pressable style={styles.item} onPress={onPress}>
              <Icon name={route.name} color={color} />
              <Text style={[styles.label, { color, fontFamily: focused ? font.black : font.extrabold }]}>
                {TAB_LABELS[route.name] ?? route.name}
              </Text>
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="binder" />
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingTop: 12,
    paddingHorizontal: 12,
  },
  item: { alignItems: 'center', gap: 4, width: 60 },
  label: { fontSize: 10, fontFamily: font.extrabold },
  scanBtn: { alignItems: 'center', gap: 4, width: 64, marginTop: -22 },
  scanFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
