import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { FadeImage } from '@/components/FadeImage';
import { colors, font } from '@/theme';

const HERO_PHOTO = 'https://images.unsplash.com/photo-1515335648329-2c4104f5f758?auto=format&fit=crop&w=1200&q=80';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[colors.night2, colors.night3]} style={styles.fill}>
      <View style={styles.heroArt}>
        {HERO_PHOTO ? (
          <FadeImage source={{ uri: HERO_PHOTO }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
        ) : (
          <Text style={styles.placeholder}>( hero photo: sea turtle underwater )</Text>
        )}
      </View>
      <LinearGradient
        colors={['rgba(10,25,41,0)', colors.night2]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.body, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.brandRow}>
          <View style={styles.mark}>
            <View style={styles.markDot} />
          </View>
          <Text style={styles.brand}>WANDERWILD</Text>
        </View>
        <Text style={styles.h1}>Follow a real{'\n'}wild animal.</Text>
        <Text style={styles.sub}>
          Every Wanderwild keepsake unlocks a living, satellite-tracked animal. Watch its real
          journey, collect its card, and fund its protection.
        </Text>
        <View style={{ gap: 10, marginTop: 26 }}>
          <Button label="Scan your code" variant="sand" onPress={() => router.push('/scan')} />
          <Button label="Enter code" variant="outline" onPress={() => router.push('/claim')} />
          <Text style={styles.skip} onPress={() => router.replace('/home')}>
            Skip for now
          </Text>
          <Text style={styles.skip} onPress={() => router.push('/sign-in?mode=sign-in')}>
            I already have an account
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heroArt: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '54%',
    backgroundColor: colors.night3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { fontFamily: 'monospace', fontSize: 11, color: '#6E8A72' },
  body: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 28 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  mark: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDot: {
    width: 10,
    height: 10,
    borderBottomLeftRadius: 10,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    backgroundColor: colors.primary,
    transform: [{ rotate: '45deg' }],
  },
  brand: { fontFamily: font.black, fontSize: 15, letterSpacing: 3, color: colors.sand },
  h1: { fontFamily: font.display, fontSize: 34, lineHeight: 38, color: colors.onDark },
  sub: {
    fontFamily: font.semibold,
    fontSize: 15.5,
    lineHeight: 24,
    color: colors.onDarkSoft,
    marginTop: 12,
    maxWidth: 320,
  },
  skip: {
    textAlign: 'center',
    fontFamily: font.bold,
    fontSize: 14,
    color: colors.onDarkFaint,
    marginTop: 6,
    paddingVertical: 6,
  },
});
