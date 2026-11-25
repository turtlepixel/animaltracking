import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon, type IconName } from '@/components/Icon';
import { colors, font, radius } from '@/theme';

/** Dark settings header with a back button and a wave edge into the cream page. */
export function SettingsHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel="Back">
        <Icon name="back" size={22} color={colors.onDark} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <Svg style={styles.wave} width="100%" height={22} viewBox="0 0 400 22" preserveAspectRatio="none">
        <Path d="M0 8 C 80 22, 160 22, 220 10 S 340 0, 400 12 L 400 22 L 0 22 Z" fill={colors.cream} />
      </Svg>
    </View>
  );
}

export function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

/** One row: optional icon, label (+ optional detail), then a chevron or a trailing control. */
export function SettingsRow({
  icon,
  label,
  detail,
  onPress,
  right,
  last,
}: {
  icon?: IconName;
  label: string;
  detail?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && onPress && styles.pressed]}
      onPress={onPress}
      disabled={!onPress}
    >
      {icon ? (
        <View style={styles.iconWrap}>
          <Icon name={icon} size={18} color={colors.forest} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={18} color={colors.faint} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.night, paddingHorizontal: 22, paddingBottom: 40 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,246,234,0.12)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: colors.onDark, fontSize: 26, fontFamily: font.bold, marginTop: -4 },
  title: { fontFamily: font.display, fontSize: 30, color: colors.onDark, marginTop: 12 },
  wave: { position: 'absolute', left: 0, right: 0, bottom: -1 },
  section: { marginTop: 18 },
  sectionTitle: { fontFamily: font.black, fontSize: 13, letterSpacing: 1, color: colors.muted, textTransform: 'uppercase', marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(27,42,65,0.08)', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 17, paddingVertical: 15, minHeight: 54 },
  divider: { borderBottomWidth: 1, borderBottomColor: 'rgba(27,42,65,0.08)' },
  pressed: { backgroundColor: 'rgba(27,42,65,0.05)' },
  iconWrap: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(31,78,121,0.09)', alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.extrabold, fontSize: 14.5, color: colors.ink },
  detail: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 2 },
  chev: { fontFamily: font.bold, fontSize: 22, color: colors.faint },
});
