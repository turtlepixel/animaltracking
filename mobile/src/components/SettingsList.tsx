import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { RoundButton } from '@/components/RoundButton';
import { colors, font, line } from '@/theme';

/** Settings header: a round back button and the title, on the cream page. */
export function SettingsHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <RoundButton icon="back" accessibilityLabel="Back" onPress={() => router.back()} />
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
    </View>
  );
}

/** A titled white card with the chunky bottom edge. */
export function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.edge}>
        <View style={styles.card}>{children}</View>
      </View>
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
      accessibilityRole={onPress ? 'button' : undefined}
    >
      {icon ? <Icon name={icon} size={22} color={colors.ink} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={18} color={colors.faint} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingBottom: 8 },
  title: { flex: 1, fontFamily: font.display, fontSize: 32, color: colors.ink },
  section: { marginTop: 26 },
  sectionTitle: { fontFamily: font.display, fontSize: 21, color: colors.ink, marginBottom: 10 },
  edge: { borderRadius: 22, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 22, backgroundColor: colors.card, borderWidth: 1.5, borderColor: line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, minHeight: 58 },
  divider: { borderBottomWidth: 1.5, borderBottomColor: line },
  pressed: { backgroundColor: colors.tan },
  label: { fontFamily: font.extrabold, fontSize: 16, color: colors.ink },
  detail: { fontFamily: font.semibold, fontSize: 13, color: colors.inkSoft, marginTop: 1 },
});
