import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCart } from '@/cart';
import { RoundButton } from '@/components/RoundButton';
import { colors, font } from '@/theme';

/** Round cart button with a count badge; opens the cart. */
export function CartButton() {
  const { count } = useCart();
  return (
    <View>
      <RoundButton icon="cart" accessibilityLabel={`Cart, ${count} item${count === 1 ? '' : 's'}`} onPress={() => router.push('/cart')} />
      {count > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.card,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: font.display, fontSize: 11.5, color: colors.onDark },
});
