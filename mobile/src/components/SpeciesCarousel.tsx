import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View, type FlatList } from 'react-native';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { haptic } from '@/haptics';
import { colors } from '@/theme';
import type { Species } from '@/types';

const ITEM = 66;

interface Props {
  species: Species[];
  owned: Set<string>;
  selectedId: string | null;
  onSelect(id: string): void;
}

/**
 * A selection wheel of species icons, like the competitor's: icons snap to the
 * centre and shrink and fade toward the edges, the selection follows the
 * centred icon live while you scroll (with a light haptic tick), and tapping
 * an icon glides it to the centre. Icons are species silhouettes (speciesGlyph.ts).
 */
export function SpeciesCarousel({ species, owned, selectedId, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Species>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const side = (width - ITEM) / 2;
  const selectedIndex = species.findIndex((s) => s.id === selectedId);
  // The last selection made by scrolling: don't scroll back to it (that fights the finger).
  const fromScroll = useRef<string | null>(null);
  const lastIndex = useRef(-1);

  useEffect(() => {
    if (selectedIndex < 0 || fromScroll.current === selectedId) return;
    list.current?.scrollToOffset({ offset: selectedIndex * ITEM, animated: true });
  }, [selectedIndex, selectedId]);

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: true,
    listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const i = Math.max(0, Math.min(species.length - 1, Math.round(e.nativeEvent.contentOffset.x / ITEM)));
      if (i === lastIndex.current) return;
      lastIndex.current = i;
      const s = species[i];
      if (s && s.id !== selectedId) {
        fromScroll.current = s.id;
        haptic('light');
        onSelect(s.id);
      }
    },
  });

  return (
    <Animated.FlatList
      ref={list}
      data={species}
      keyExtractor={(s) => s.id}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={ITEM}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: side }}
      getItemLayout={(_, i) => ({ length: ITEM, offset: ITEM * i, index: i })}
      onScroll={onScroll}
      scrollEventThrottle={16}
      renderItem={({ item, index }) => {
        const on = item.id === selectedId;
        const mine = owned.has(item.id);
        // Distance from the centre, in items: 0 at the centre, ±2.5 near the edges.
        const range = [(index - 3) * ITEM, (index - 1) * ITEM, index * ITEM, (index + 1) * ITEM, (index + 3) * ITEM];
        const scale = scrollX.interpolate({ inputRange: range, outputRange: [0.62, 0.8, 1.12, 0.8, 0.62], extrapolate: 'clamp' });
        const opacity = scrollX.interpolate({ inputRange: range, outputRange: [0.35, 0.75, 1, 0.75, 0.35], extrapolate: 'clamp' });
        return (
          <Pressable
            style={styles.item}
            onPress={() => {
              fromScroll.current = null;
              onSelect(item.id);
            }}
            accessibilityLabel={item.common_name}
            accessibilityState={{ selected: on }}
          >
            <Animated.View style={{ transform: [{ scale }], opacity }}>
              <View style={[styles.circle, mine ? styles.owned : styles.unowned, on && styles.selected]}>
                <SpeciesGlyph glyph={glyphKeyFor(item.common_name, item.category)} size={40} color={mine || on ? colors.onDark : colors.onDarkSoft} bg={colors.night3} />
              </View>
            </Animated.View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  item: { width: ITEM, height: ITEM + 14, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.night3, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  owned: { borderColor: colors.gold },
  unowned: { borderColor: 'rgba(255,246,234,0.45)', borderStyle: 'dashed' },
  selected: { borderWidth: 3, borderColor: colors.onDark, borderStyle: 'solid' },
});
