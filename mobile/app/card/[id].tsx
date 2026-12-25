import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { getJourney, getProductForSpecies } from '@/api';
import { formatCardNo } from '@/cardCatalog';
import { Button } from '@/components/Button';
import { fillArt, SCENES } from '@/components/art/assets';
import { AnimalCard } from '@/components/card/AnimalCard';
import { BattleStats, SpeciesNotes } from '@/components/card/BackDrawers';
import type { BackSection } from '@/components/card/CardBack';
import { CARD_RATIO, SET_STYLE } from '@/components/card/cardStyle';
import { Drawer } from '@/components/Drawer';
import { FadeImage } from '@/components/FadeImage';
import { RoundButton } from '@/components/RoundButton';
import { Skeleton } from '@/components/Skeleton';
import { haptic } from '@/haptics';
import { colors, font } from '@/theme';
import type { JourneyPoint } from '@/types';
import { useCatalog } from '@/useCatalog';
import { useQuizPasses } from '@/useQuizPasses';

/**
 * One card, big, over its habitat painting. Owned cards flip to a documentary
 * back whose rows open drawers (species notes, who tracks it, the photo) or the
 * journey. Locked cards point to the keepsake that unlocks the species.
 */
export default function CardScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { catalog, loaded, replays, replaysLoaded } = useCatalog();
  const { passes } = useQuizPasses();
  const entry = catalog.byId.get(String(id)) ?? null;
  // Fit the card between the top bar and the button on short phones too.
  const cardW = Math.min(width - 48, 360, (height - insets.top - insets.bottom - 220) / CARD_RATIO);

  const [flipped, setFlipped] = useState(false);
  const [opening, setOpening] = useState(false);
  const [section, setSection] = useState<BackSection | null>(null);
  const drawer = useRef<BottomSheetModal>(null);

  // The route of a card you don't own, loaded the first time the card is turned over.
  const [route, setRoute] = useState<JourneyPoint[]>([]);
  const extraRequested = useRef(false);
  useEffect(() => {
    if (!flipped || !entry || extraRequested.current) return;
    extraRequested.current = true;
    // Your own animal's route is its path so far in the replay (set below), never the whole record.
    if (!entry.owned) {
      getJourney(entry.animal.id, 120)
        .then((j) => setRoute(j?.points ?? []))
        .catch(() => {});
    }
  }, [flipped, entry]);

  // A freshly revealed card arrives with a little flourish.
  const enter = useRef(new Animated.Value(fresh === '1' ? 0 : 1)).current;
  useEffect(() => {
    if (fresh !== '1' || !entry) return;
    haptic('success');
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
  }, [fresh, entry, enter]);

  function open(s: BackSection) {
    haptic('light');
    setSection(s);
    // Present after the content for this section has rendered, so it sizes to fit.
    requestAnimationFrame(() => drawer.current?.present());
  }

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
  // Which animal a keepsake unlocks is a surprise, so promise the species, not this one.
  const inSpecies = [...catalog.byId.values()].filter((e) => e.animal.species_id === a?.species_id && e.animal.is_assignable !== false).length;
  const set = entry ? SET_STYLE[entry.set] : null;
  const scene = entry && entry.set !== 'other' ? SCENES[entry.set] : null;
  const photo = a?.hero_image ?? a?.species?.hero_image ?? null;

  return (
    <View style={styles.fill}>
      {scene ? <Image source={scene} style={fillArt} resizeMode="cover" blurRadius={1} /> : null}
      <View style={[StyleSheet.absoluteFill, styles.shade]} />

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} />
        {entry && set ? (
          <View style={styles.pill}>
            <Text style={styles.pillText}>
              {set.label} set · {formatCardNo(entry.no, entry.total).split('/')[0]}
            </Text>
          </View>
        ) : (
          <View />
        )}
        {entry?.owned ? (
          <RoundButton
            icon="share"
            accessibilityLabel="Share this card"
            onPress={() => Share.share({ message: `I'm following ${a?.name}, a real ${speciesName.toLowerCase()}, on Wanderling.` }).catch(() => {})}
          />
        ) : (
          <View style={{ width: 46 }} />
        )}
      </View>

      <View style={styles.center}>
        {!loaded ? (
          <Skeleton dark width={cardW} height={cardW * CARD_RATIO} round={22} />
        ) : !entry ? (
          <Text style={styles.missing}>This card isn't in the collection any more.</Text>
        ) : (
          <Animated.View style={{ opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
            <AnimalCard
              entry={entry}
              size="full"
              width={cardW}
              flipped={flipped}
              route={entry.owned ? (replays.get(entry.animal.id)?.replay.path ?? []) : route}
              onPress={entry.owned ? () => setFlipped((f) => !f) : undefined}
              onOpen={open}
              onRoute={() => router.push(`/journey/${entry.animal.id}`)}
              expert={passes.species.has(entry.animal.species_id)}
            />
          </Animated.View>
        )}
        {entry?.owned ? (
          <Pressable onPress={() => setFlipped((f) => !f)} hitSlop={14} accessibilityRole="button">
            <Text style={styles.hint}>{flipped ? 'Tap here to see the front' : 'Tap the card to turn it over'}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ paddingBottom: insets.bottom + 18, paddingHorizontal: 22 }}>
        {entry?.owned ? (
          <View style={styles.ownedFoot}>
            <Button label="Follow the journey" onPress={() => router.push(`/journey/${entry.animal.id}`)} style={{ flex: 1 }} />
            <RoundButton
              icon="camera"
              accessibilityLabel="Camera mode: put this card in your room"
              onPress={() => router.push(`/camera/${entry.animal.id}`)}
              size={52}
            />
          </View>
        ) : entry ? (
          <View style={styles.lockedFoot}>
            <Text style={styles.lockedText}>
              {inSpecies > 1
                ? `Each ${speciesName} keepsake introduces you to one of ${inSpecies} real animals.`
                : `A keepsake introduces you to a real ${speciesName}.`}
            </Text>
            <Button label={`See the ${speciesName} keepsake`} loading={opening} onPress={getIt} />
          </View>
        ) : null}
      </View>

      {a ? (
        <Drawer
          ref={drawer}
          title={section === 'stats' ? 'Battle stats' : section === 'photo' ? a.name : 'Species notes'}
          onDismiss={() => setSection(null)}
        >
          {section === 'notes' ? <SpeciesNotes animal={a} /> : null}
          {section === 'stats' && !replays.get(a.id) ? (
            <Text style={styles.drawerNote}>
              {replaysLoaded
                ? `${a.name}'s journey couldn't load just now, so there are no numbers yet. Check your connection and open this again.`
                : `Loading ${a.name}'s journey…`}
            </Text>
          ) : null}
          {section === 'stats' && replays.get(a.id) ? (
            <BattleStats
              animal={a}
              info={replays.get(a.id)!}
              onPlay={() => {
                drawer.current?.dismiss();
                router.push('/battle');
              }}
            />
          ) : null}
          {section === 'photo' && photo ? (
            <View style={[styles.photoBox, { height: Math.min(width - 44, 420) }]}>
              <FadeImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            </View>
          ) : null}
        </Drawer>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  drawerNote: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.inkSoft, paddingBottom: 12 },
  fill: { flex: 1, backgroundColor: colors.night },
  shade: { backgroundColor: 'rgba(10,31,51,0.28)' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  pill: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 18, height: 40, justifyContent: 'center' },
  pillText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  hint: {
    fontFamily: font.title,
    fontSize: 15,
    color: colors.onDark,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 6,
  },
  missing: { fontFamily: font.bold, fontSize: 15, color: colors.onDark, textAlign: 'center', paddingHorizontal: 40 },
  ownedFoot: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lockedFoot: { gap: 12 },
  lockedText: {
    fontFamily: font.bold,
    fontSize: 15,
    lineHeight: 21,
    color: colors.onDark,
    textAlign: 'center',
    paddingHorizontal: 12,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 6,
  },
  photoBox: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.night3 },
});
