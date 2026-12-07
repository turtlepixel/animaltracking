import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View, type FlatList } from 'react-native';
import { SpeciesGlyph } from '@/components/SpeciesGlyph';
import { glyphKeyFor } from '@/speciesGlyph';
import { haptic } from '@/haptics';
import { colors, habitat } from '@/theme';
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
 * an icon glides it to the centre. Icons are species silhouettes (speciesGlyph.ts)
 * in their habitat's colours: solid ring for species you follow, dashed for the rest.
 */
export function SpeciesCarousel({ species, owned, selectedId, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Species>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const side = (width - ITEM) / 2;
  const selectedIndex = species.findIndex((s) => s.id === selectedId);
  // The last selection made by scrolling: don't scroll back to it (that fights the finger).
  const fromScroll = useRef<string | null>(null);
  // While we glide to a selection, ignore the species the wheel passes on the
  // way; otherwise each one briefly becomes the selection (label, haptic and
  // globe all flicker) before the target lands.
  const gliding = useRef<number | null>(null);
  const lastIndex = useRef(-1);
  // A scroll asked for before the list's content is laid out is clamped to 0,
  // which left the wheel centred on the first species while another was
  // selected. So the first placement waits until the content is wide enough,
  // and jumps there without animation.
  const placed = useRef(false);
  const contentW = useRef(0);

  function place() {
    if (placed.current || selectedIndex < 0) return;
    if (contentW.current < 2 * side + (selectedIndex + 1) * ITEM) return;
    placed.current = true;
    scrollTo(selectedIndex, false);
  }

  function scrollTo(index: number, animated: boolean) {
    gliding.current = index;
    lastIndex.current = index;
    list.current?.scrollToOffset({ offset: index * ITEM, animated });
    if (!animated) gliding.current = null;
  }

  useEffect(() => {
    if (selectedIndex < 0) return;
    if (!placed.current) return place();
    if (fromScroll.current === selectedId) return;
    scrollTo(selectedIndex, true);
  }, [selectedIndex, selectedId]);

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: true,
    listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const i = Math.max(0, Math.min(species.length - 1, Math.round(e.nativeEvent.contentOffset.x / ITEM)));
      if (gliding.current != null) {
        if (i === gliding.current) gliding.current = null;
        return;
      }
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

  // A finger on the wheel always wins over a glide still in progress.
  const onScrollBeginDrag = () => {
    gliding.current = null;
  };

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
      onScrollBeginDrag={onScrollBeginDrag}
      onContentSizeChange={(w) => {
        contentW.current = w;
        place();
      }}
      scrollEventThrottle={16}
      renderItem={({ item, index }) => {
        const on = item.id === selectedId;
        const mine = owned.has(item.id);
        const t = habitat[item.biome ?? 'other'];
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
              <View
                style={[
                  styles.circle,
                  { backgroundColor: on || mine ? t.main : t.tint, borderColor: on ? colors.primary : mine ? t.deep : t.main },
                  !mine && !on && styles.unowned,
                  on && styles.selected,
                ]}
              >
                <SpeciesGlyph
                  glyph={glyphKeyFor(item.common_name, item.category)}
                  size={38}
                  color={on || mine ? colors.onDark : t.ink}
                  bg={on || mine ? t.main : t.tint}
                />
              </View>
            </Animated.View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  item: { width: ITEM, height: ITEM + 10, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  unowned: { borderStyle: 'dashed' },
  selected: { borderWidth: 4 },
});
