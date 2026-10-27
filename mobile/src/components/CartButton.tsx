import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { useCart } from '@/cart';
import { colors, font } from '@/theme';

/** Cart icon with a count badge; opens the cart. */
export function CartButton({ color = colors.onDark }: { color?: string }) {
  const { count } = useCart();
  return (
    <Pressable style={styles.btn} onPress={() => router.push('/cart')} accessibilityLabel={`Cart, ${count} item${count === 1 ? '' : 's'}`} hitSlop={8}>
      <Svg width={26} height={24} viewBox="0 0 26 24">
        <Path d="M1.5 2h3.2l2.6 13h13.4l2.3-9.5H6.2" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={9.5} cy={20} r={1.9} fill={color} />
        <Circle cx={18.5} cy={20} r={1.9} fill={color} />
      </Svg>
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: font.black, fontSize: 10.5, color: colors.ink },
});
