import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAnimal, getJourney, getPartnerForSpecies, getProductForSpecies } from '@/api';
import { Button } from '@/components/Button';
import { AnimalCard } from '@/components/card/AnimalCard';
import type { CardBackData } from '@/components/card/CardBack';
import { CARD_RATIO, SET_STYLE } from '@/components/card/cardStyle';
import { Icon } from '@/components/Icon';
import { Skeleton } from '@/components/Skeleton';
import { haptic } from '@/haptics';
import { colors, font } from '@/theme';
import { useCatalog } from '@/useCatalog';

/** One card, big. Owned cards flip to their documentary back; locked ones point to the keepsake. */
export default function CardScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { catalog, loaded } = useCatalog();
  const entry = catalog.byId.get(String(id)) ?? null;
  // Fit the card between the header and the buttons on short phones too.
  const cardW = Math.min(width - 56, 340, (height - insets.top - insets.bottom - 230) / CARD_RATIO);

  const [flipped, setFlipped] = useState(false);
  const [back, setBack] = useState<CardBackData | null>(null);
  const backRequested = useRef(false);
  const [opening, setOpening] = useState(false);

  // Load the back the first time it's turned over.
  useEffect(() => {
    if (!flipped || !entry || backRequested.current) return;
    backRequested.current = true;
    const a = entry.animal;
    Promise.all([
      getAnimal(a.id).catch(() => null),
      getPartnerForSpecies(a.species_id).catch(() => null),
      getJourney(a.id, 120).catch(() => null),
    ]).then(([full, partner, journey]) =>
      setBack({ partner, trackedBy: full?.data_source?.attribution_text ?? null, route: journey?.points ?? [] }),
    );
  }, [flipped, entry]);

  // A freshly revealed card arrives with a little flourish.
  const enter = useRef(new Animated.Value(fresh === '1' ? 0 : 1)).current;
  useEffect(() => {
    if (fresh !== '1' || !entry) return;
    haptic('success');
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
  }, [fresh, entry, enter]);

  async function getIt() {
    if (!entry) return;
    setOpening(true);
    try {
      const product = await getProductForSpecies(entry.animal.species_id);
      router.push(product ? `/product/${product.id}` : '/shop');
    } catch {
      router.push('/shop');
    } finally {
      setOpening(false);
    }
  }

  const a = entry?.animal;
  const speciesName = a?.species?.common_name ?? 'animal';

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.top}>
        <Pressable style={styles.iconBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} accessibilityLabel="Back">
          <Icon name="back" size={22} color={colors.onDark} />
        </Pressable>
        {entry ? <Text style={styles.setLabel}>{SET_STYLE[entry.set].label} set</Text> : <View />}
        {entry?.owned ? (
          <Pressable
            style={styles.iconBtn}
            onPress={() => Share.share({ message: `I'm following ${a?.name}, a real ${speciesName.toLowerCase()}, on Wanderwild.` }).catch(() => {})}
            accessibilityLabel="Share this card"
          >
            <Icon name="share" size={20} color={colors.onDark} />
          </Pressable>
        ) : (
          <View style={styles.iconBtn} />
        )}
      </View>

      <View style={styles.center}>
        {!loaded ? (
          <Skeleton dark width={cardW} height={cardW * CARD_RATIO} round={18} />
        ) : !entry ? (
          <Text style={styles.missing}>This card isn't in the collection any more.</Text>
        ) : (
          <Animated.View style={{ opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
            <AnimalCard
              entry={entry}
              size="full"
              width={cardW}
              flipped={flipped}
              back={back}
              onPress={entry.owned ? () => setFlipped((f) => !f) : undefined}
            />
          </Animated.View>
        )}
        {entry?.owned ? <Text style={styles.hint}>{flipped ? 'Tap to see the front' : 'Tap the card to turn it over'}</Text> : null}
      </View>

      {entry?.owned ? (
        <Button label="Follow the journey" onPress={() => router.push(`/journey/${entry.animal.id}`)} style={styles.cta} />
      ) : entry ? (
        <View style={styles.lockedFoot}>
          <Text style={styles.lockedText}>
            Get a {speciesName} keepsake and you might meet {a?.name}.
          </Text>
          <Button label={`See the ${speciesName} keepsake`} variant="sand" loading={opening} onPress={getIt} style={styles.cta} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.night },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,234,0.12)', alignItems: 'center', justifyContent: 'center' },
  setLabel: { fontFamily: font.extrabold, fontSize: 14, color: colors.onDarkSoft },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  hint: { fontFamily: font.bold, fontSize: 12.5, color: colors.onDarkFaint },
  missing: { fontFamily: font.bold, fontSize: 15, color: colors.onDarkSoft, textAlign: 'center', paddingHorizontal: 40 },
  cta: { marginHorizontal: 20 },
  lockedFoot: { gap: 12 },
  lockedText: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.onDarkSoft, textAlign: 'center', paddingHorizontal: 32 },
});
