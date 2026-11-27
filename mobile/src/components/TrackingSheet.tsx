import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { colors, edge, font } from '@/theme';
import type { Animal } from '@/types';

export type TrackingTab = 'updates' | 'about';

// Peek shows the header and the newest two or three stops over the map.
const SNAP_POINTS = ['38%', '92%'];

interface Props {
  animal: Animal;
  rank: { rank: number | null; total: number } | null;
  tab: TrackingTab;
  onTabChange(t: TrackingTab): void;
  children: React.ReactNode;
}

/**
 * The draggable sheet over the tracking map: who you're following, your
 * follower rank, and the Updates / About switch. Tab content is passed in.
 */
export function TrackingSheet({ animal, rank, tab, onTabChange, children }: Props) {
  const insets = useSafeAreaInsets();
  const thumb = animal.hero_image ?? animal.species?.hero_image ?? null;
  return (
    <BottomSheet
      index={0}
      snapPoints={SNAP_POINTS}
      backgroundStyle={styles.bg}
      handleIndicatorStyle={styles.handle}
      enableDynamicSizing={false}
    >
      <View style={styles.header}>
        <View style={styles.thumb}>{thumb ? <FadeImage source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}</View>
        <View style={styles.titleCol}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {animal.name}
            </Text>
            {rank?.rank != null ? (
              <Chip
                icon="crown"
                tone="gold"
                size="sm"
                label={`Follower #${rank.rank.toLocaleString('en-US')} of ${rank.total.toLocaleString('en-US')}`}
                style={{ flexShrink: 1 }}
              />
            ) : null}
          </View>
          <View style={styles.segment} accessibilityRole="tablist">
            {(['updates', 'about'] as const).map((t) => {
              const on = tab === t;
              return (
                <Pressable
                  key={t}
                  style={[styles.segItem, on && styles.segOn]}
                  onPress={() => onTabChange(t)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.segText, on && styles.segTextOn]}>{t === 'updates' ? 'Updates' : 'About'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>{children}</BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.cream, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  handle: { backgroundColor: colors.handle, width: 46, height: 5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingBottom: 6 },
  thumb: { width: 76, height: 76, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.sandDim },
  titleCol: { flex: 1, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: font.display, fontSize: 32, color: colors.ink, flexShrink: 1 },
  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, borderWidth: 1.5, borderColor: colors.tan, padding: 3 },
  segItem: { flex: 1, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary, borderBottomWidth: edge.pressed + 1, borderBottomColor: colors.primaryDark },
  segText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  segTextOn: { color: colors.onDark },
});
