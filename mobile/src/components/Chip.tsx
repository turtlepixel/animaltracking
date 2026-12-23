import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { card, colors, font, habitat } from '@/theme';

export type ChipTone = keyof typeof habitat | 'coral' | 'gold' | 'danger' | 'neutral';

const TONES: Record<ChipTone, { bg: string; fg: string }> = {
  ocean: { bg: habitat.ocean.tint, fg: habitat.ocean.ink },
  savanna: { bg: habitat.savanna.tint, fg: habitat.savanna.ink },
  forest: { bg: habitat.forest.tint, fg: habitat.forest.ink },
  skies: { bg: habitat.skies.tint, fg: habitat.skies.ink },
  other: { bg: habitat.other.tint, fg: habitat.other.ink },
  coral: { bg: colors.primaryTint, fg: colors.primaryDark },
  gold: { bg: colors.goldTint, fg: card.frameInk.rare },
  danger: { bg: colors.primaryTint, fg: colors.terracotta },
  neutral: { bg: colors.tan, fg: colors.inkSoft },
};

/** A small rounded label with an optional icon: habitat, diet, status, counts. */
export function Chip({
  label,
  icon,
  tone = 'neutral',
  size = 'md',
  style,
}: {
  label: string;
  icon?: IconName;
  tone?: ChipTone;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}) {
  const t = TONES[tone];
  const sm = size === 'sm';
  return (
    <View style={[styles.chip, { backgroundColor: t.bg, paddingHorizontal: sm ? 9 : 12, height: sm ? 26 : 32 }, style]}>
      {icon ? <Icon name={icon} size={sm ? 14 : 16} color={t.fg} /> : null}
      <Text style={[styles.text, { color: t.fg, fontSize: sm ? 12 : 13.5 }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, alignSelf: 'flex-start' },
  text: { fontFamily: font.extrabold, flexShrink: 1 },
});
