import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import Svg, { Path } from 'react-native-svg';
import { colors, font } from '@/theme';
import type { Animal } from '@/types';

export type TrackingTab = 'updates' | 'about';

const SNAP_POINTS = ['30%', '92%'];

interface Props {
  animal: Animal;
  rank: { rank: number | null; total: number } | null;
  tab: TrackingTab;
  onTabChange(t: TrackingTab): void;
  onShare(): void;
  children: React.ReactNode;
}

/**
 * The draggable card over the tracking map: who you're following, your
 * follower rank, and the Updates / About tabs. Tab content is passed in.
 */
export function TrackingSheet({ animal, rank, tab, onTabChange, onShare, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <BottomSheet
      index={0}
      snapPoints={SNAP_POINTS}
      backgroundStyle={styles.bg}
      handleIndicatorStyle={styles.handle}
      enableDynamicSizing={false}
    >
      <View style={styles.header}>
        <View style={styles.ring}>
          {animal.hero_image ? (
            <Image source={{ uri: animal.hero_image }} style={styles.avatar} resizeMode="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarEmpty]} />
          )}
        </View>
        <View style={styles.titleCol}>
          <Text style={styles.name} numberOfLines={1}>
            {animal.name}
          </Text>
          {rank?.rank != null ? (
            <Text style={styles.rank}>
              You're follower <Text style={styles.rankNum}>#{rank.rank.toLocaleString('en-US')}</Text> of{' '}
              {rank.total.toLocaleString('en-US')}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onShare} hitSlop={10} accessibilityLabel={`Share ${animal.name}`}>
          <Svg width={24} height={26} viewBox="0 0 24 26">
            <Path d="M12 2v14M7 6.5L12 2l5 4.5" fill="none" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M7 10H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V12a2 2 0 00-2-2h-2" fill="none" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Pressable>
      </View>

      <View style={styles.tabs}>
        {(['updates', 'about'] as const).map((t) => {
          const on = tab === t;
          return (
            <Pressable key={t} style={styles.tab} onPress={() => onTabChange(t)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[styles.tabText, on && styles.tabTextOn]}>{t === 'updates' ? 'Updates' : 'About'}</Text>
              <View style={[styles.underline, on && styles.underlineOn]} />
            </Pressable>
          );
        })}
      </View>

      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>{children}</BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handle: { backgroundColor: 'rgba(34,48,30,0.18)', width: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 2 },
  ring: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.goldDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarEmpty: { backgroundColor: colors.sandDim },
  titleCol: { flex: 1 },
  name: { fontFamily: font.black, fontSize: 22, color: colors.primary },
  rank: { fontFamily: font.semibold, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  rankNum: { fontFamily: font.black, color: colors.ink },
  tabs: { flexDirection: 'row', marginTop: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(34,48,30,0.08)' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 6 },
  tabText: { fontFamily: font.bold, fontSize: 15, color: colors.muted, paddingBottom: 9 },
  tabTextOn: { fontFamily: font.black, color: colors.ink },
  underline: { height: 3, alignSelf: 'stretch', marginHorizontal: 24, borderRadius: 2, backgroundColor: 'transparent' },
  underlineOn: { backgroundColor: colors.primary },
});
