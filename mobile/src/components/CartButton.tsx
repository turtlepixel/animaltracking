import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCart } from '@/cart';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';

/** Cart icon with a count badge; opens the cart. */
export function CartButton({ color = colors.onDark }: { color?: string }) {
  const { count } = useCart();
  return (
    <Pressable style={styles.btn} onPress={() => router.push('/cart')} accessibilityLabel={`Cart, ${count} item${count === 1 ? '' : 's'}`} hitSlop={8}>
      <Icon name="cart" size={26} color={color} />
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
