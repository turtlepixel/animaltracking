import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { liveStatus } from '@/cardCatalog';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import { formatDistance } from '@/units';
import { colors, edge, font } from '@/theme';
import type { Animal } from '@/types';

export type TrackingTab = 'updates' | 'about';

// Peek shows the header and the newest two or three stops over the map.
const SNAP_POINTS = ['42%', '92%'];

interface Props {
  animal: Animal;
  rank: { rank: number | null; total: number } | null;
  tab: TrackingTab;
  onTabChange(t: TrackingTab): void;
  /** Opens this animal's trading card. */
  onOpenCard?(): void;
  children: React.ReactNode;
}

/**
 * The draggable sheet over the tracking map: who you're following, your
 * follower rank, and the Updates / About switch. Tab content is passed in.
 */
export function TrackingSheet({ animal, rank, tab, onTabChange, onOpenCard, children }: Props) {
  const insets = useSafeAreaInsets();
  const { units } = usePrefs();
  const active = liveStatus(animal) === 'active';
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
        <Pressable onPress={onOpenCard} disabled={!onOpenCard} accessibilityRole="button" accessibilityLabel={`Open ${animal.name}'s card`}>
          <View style={styles.thumb}>{thumb ? <FadeImage source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}</View>
          {onOpenCard ? (
            <View style={styles.cardBadge}>
              <Icon name="cards" size={14} color={colors.onDark} />
            </View>
          ) : null}
        </Pressable>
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
          <View style={styles.stats}>
            <Chip size="sm" tone="ocean" icon="pin" label={formatDistance(animal.total_km ?? 0, units)} />
            <Chip size="sm" tone="savanna" icon="calendar" label={`${animal.total_days ?? 0} days`} />
            <Chip size="sm" tone={active ? 'forest' : 'neutral'} icon="signal" label={active ? 'Active' : 'Quiet'} />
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
  titleCol: { flex: 1, gap: 7 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cardBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: font.display, fontSize: 32, color: colors.ink, flexShrink: 1 },
  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 999, borderWidth: 1.5, borderColor: colors.tan, padding: 3 },
  segItem: { flex: 1, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary, borderBottomWidth: edge.pressed + 1, borderBottomColor: colors.primaryDark },
  segText: { fontFamily: font.display, fontSize: 17, color: colors.ink },
  segTextOn: { color: colors.onDark },
});
