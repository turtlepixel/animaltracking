import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Share, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { RarityBadge } from '@/components/RarityBadge';
import { claimAnimal, devSimulateScan, getSpecies } from '@/api';
import { tierOf } from '@/rarity';
import { colors, font, radius } from '@/theme';
import type { RevealResult } from '@/types';

const MIN_SUSPENSE_MS = 2400;

export default function Reveal() {
  const { code, dev } = useLocalSearchParams<{ code?: string; dev?: string }>();
  const isDev = dev === '1';
  const [phase, setPhase] = useState<'loading' | 'done' | 'error'>('loading');
  const [result, setResult] = useState<RevealResult | null>(null);
  const [speciesName, setSpeciesName] = useState<string>('');
  const [scientific, setScientific] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  const pop = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // radar rings loop
    const loop = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.timing(v, { toValue: 1, duration: 2400, delay, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      );
    const anims = [loop(ring1, 0), loop(ring2, 800), loop(ring3, 1600)];
    anims.forEach((a) => a.start());
    Animated.timing(bar, { toValue: 1, duration: MIN_SUSPENSE_MS, useNativeDriver: false }).start();

    let cancelled = false;
    const startedAt = Date.now();

    (async () => {
      try {
        const res = isDev ? await devSimulateScan() : await claimAnimal(String(code));
        const sp = await getSpecies(res.animal.species_id).catch(() => null);
        if (cancelled) return;
        setResult(res);
        setSpeciesName(sp?.common_name ?? '');
        setScientific(sp?.scientific_name ?? '');
        const wait = Math.max(0, MIN_SUSPENSE_MS - (Date.now() - startedAt));
        setTimeout(() => {
          if (cancelled) return;
          anims.forEach((a) => a.stop());
          setPhase('done');
          Animated.spring(pop, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
        }, wait);
      } catch (e) {
        if (cancelled) return;
        anims.forEach((a) => a.stop());
        setErrorMsg(e instanceof Error ? e.message : 'Something went wrong.');
        setPhase('error');
      }
    })();

    return () => {
      cancelled = true;
      anims.forEach((a) => a.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (phase === 'error') {
    return (
      <LinearGradient colors={[colors.night, colors.night3]} style={styles.errWrap}>
        <Text style={styles.errTitle}>Hmm, that code didn't work</Text>
        <Text style={styles.errMsg}>{errorMsg}</Text>
        <View style={{ gap: 10, width: '100%', maxWidth: 300, marginTop: 24 }}>
          <Button label="Try another code" variant="sand" onPress={() => router.replace('/claim')} />
          <Button label="Back" variant="outline" onPress={() => router.replace('/home')} />
        </View>
      </LinearGradient>
    );
  }

  if (phase === 'loading') {
    const ringStyle = (v: Animated.Value) => ({
      opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
      transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.4] }) }],
    });
    return (
      <LinearGradient colors={[colors.night, colors.night3]} style={styles.loadWrap}>
        <View style={styles.radar}>
          <Animated.View style={[styles.ring, ringStyle(ring1)]} />
          <Animated.View style={[styles.ring, ringStyle(ring2)]} />
          <Animated.View style={[styles.ring, ringStyle(ring3)]} />
          <View style={styles.radarCore}>
            <View style={styles.coreDot} />
          </View>
        </View>
        <Text style={styles.loadTitle}>Your animal is out there…</Text>
        <Text style={styles.loadSub}>Connecting to the satellite tracker and retrieving its recorded journey.</Text>
        <View style={styles.track}>
          <Animated.View
            style={[styles.trackFill, { width: bar.interpolate({ inputRange: [0, 1], outputRange: ['6%', '100%'] }) }]}
          />
        </View>
      </LinearGradient>
    );
  }

  const a = result!.animal;
  const tier = tierOf(a.rarity);
  return (
    <LinearGradient colors={['#2E5238', colors.night2]} style={styles.doneWrap}>
      <Text style={styles.adopted}>YOU ADOPTED</Text>
      <Animated.View
        style={{
          opacity: pop,
          transform: [
            { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) },
            { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
          ],
        }}
      >
        <View style={[styles.card, { shadowColor: '#000' }]}>
          <View style={[styles.cardRing, { borderColor: tier.ring }]}>
            <View style={styles.cardPhoto}>
              {a.hero_image ? (
                <Image source={{ uri: a.hero_image }} resizeMode="cover" style={StyleSheet.absoluteFillObject} />
              ) : (
                <Text style={styles.photoText}>( {a.name} photo )</Text>
              )}
              <View style={styles.badgeAbs}>
                <RarityBadge rarity={a.rarity} />
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.animalName}>{a.name}</Text>
              <Text style={styles.animalSpecies}>
                {speciesName}
                {scientific ? ' · ' : ''}
                <Text style={{ fontStyle: 'italic' }}>{scientific}</Text>
              </Text>
              <View style={styles.statRow}>
                <View style={styles.statPill}>
                  <Text style={styles.statText}>{a.total_km.toLocaleString()} km traveled</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statText}>{a.total_days} days tracked</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>

      {a.tagged_place ? <Text style={styles.taggedLine}>Tagged in {a.tagged_place}</Text> : null}

      <View style={{ gap: 10, width: '100%', maxWidth: 300, marginTop: 22 }}>
        <Button label={`View ${a.name}'s journey`} variant="sand" onPress={() => router.replace(`/journey/${a.id}`)} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="My collection"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => router.replace('/my-animals')}
          />
          <Button
            label="Share"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => Share.share({ message: `I just adopted ${a.name}, a real tracked ${speciesName}, on Wanderwild!` })}
          />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  radar: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: 'rgba(232,223,200,0.5)',
  },
  radarCore: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreDot: {
    width: 16,
    height: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    backgroundColor: colors.primary,
    transform: [{ rotate: '45deg' }],
  },
  loadTitle: { fontFamily: font.black, fontSize: 26, color: '#F7F2E7', textAlign: 'center', marginTop: 34 },
  loadSub: {
    fontFamily: font.semibold,
    fontSize: 14.5,
    color: colors.onDarkFaint,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
    maxWidth: 280,
  },
  track: {
    width: 220,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(232,223,200,0.15)',
    marginTop: 28,
    overflow: 'hidden',
  },
  trackFill: { height: '100%', borderRadius: 999, backgroundColor: colors.sand },

  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  adopted: { fontFamily: font.black, fontSize: 13, letterSpacing: 4, color: '#C9D3BE', marginBottom: 18 },
  card: { width: 280 },
  cardRing: {
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    overflow: 'hidden',
    borderWidth: 5,
  },
  cardPhoto: {
    height: 205,
    backgroundColor: colors.sandDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: { fontFamily: 'monospace', fontSize: 10.5, color: '#7C8A72' },
  badgeAbs: { position: 'absolute', top: 12, left: 12 },
  cardBody: { padding: 18, alignItems: 'center' },
  animalName: { fontFamily: font.black, fontSize: 28, color: colors.ink },
  animalSpecies: { fontFamily: font.bold, fontSize: 13.5, color: colors.muted, marginTop: 2 },
  statRow: { flexDirection: 'row', gap: 6, marginTop: 14 },
  statPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: '#EFE8D6' },
  statText: { fontFamily: font.extrabold, fontSize: 11.5, color: colors.inkSoft },
  taggedLine: { fontFamily: font.bold, fontSize: 13.5, color: colors.onDarkFaint, marginTop: 18, textAlign: 'center' },

  errWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  errTitle: { fontFamily: font.black, fontSize: 24, color: '#F7F2E7', textAlign: 'center' },
  errMsg: { fontFamily: font.semibold, fontSize: 14, color: colors.onDarkFaint, textAlign: 'center', marginTop: 10 },
});
