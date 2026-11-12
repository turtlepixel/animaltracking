import React, { useEffect, useRef } from 'react';
import { FlatList, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { FadeImage } from '@/components/FadeImage';
import { colors } from '@/theme';
import type { Species } from '@/types';

const ITEM = 64;

interface Props {
  species: Species[];
  owned: Set<string>;
  selectedId: string | null;
  onSelect(id: string): void;
}

/** Round species icons that snap to the centre; the centred one is selected. */
export function SpeciesCarousel({ species, owned, selectedId, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Species>>(null);
  const side = (width - ITEM) / 2;
  const selectedIndex = species.findIndex((s) => s.id === selectedId);

  // Keep the selected species centred when it changes from outside (or on load).
  useEffect(() => {
    if (selectedIndex < 0) return;
    list.current?.scrollToOffset({ offset: selectedIndex * ITEM, animated: true });
  }, [selectedIndex]);

  return (
    <FlatList
      ref={list}
      data={species}
      keyExtractor={(s) => s.id}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={ITEM}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: side }}
      getItemLayout={(_, i) => ({ length: ITEM, offset: ITEM * i, index: i })}
      onMomentumScrollEnd={(e) => {
        const i = Math.round(e.nativeEvent.contentOffset.x / ITEM);
        const s = species[Math.max(0, Math.min(species.length - 1, i))];
        if (s && s.id !== selectedId) onSelect(s.id);
      }}
      renderItem={({ item }) => {
        const on = item.id === selectedId;
        const mine = owned.has(item.id);
        return (
          <Pressable style={styles.item} onPress={() => onSelect(item.id)} accessibilityLabel={item.common_name} accessibilityState={{ selected: on }}>
            <View style={[styles.circle, on && styles.circleOn, mine && styles.owned, !mine && !on && styles.unowned]}>
              {item.hero_image ? <FadeImage source={{ uri: item.hero_image }} style={styles.photo} resizeMode="cover" /> : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  item: { width: ITEM, height: ITEM + 8, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.night3,
    borderWidth: 2,
    borderColor: 'rgba(247,242,231,0.35)',
  },
  circleOn: { width: 64, height: 64, borderRadius: 32 },
  owned: { borderWidth: 3, borderColor: colors.gold },
  unowned: { opacity: 0.5 },
  photo: { width: '100%', height: '100%' },
});
