import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, font } from '@/theme';

/** A blocking error: binoculars, what happened, and one way out. */
export function FullScreenError({ title, detail, onOk }: { title: string; detail?: string; onOk(): void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}>
      <View style={styles.body}>
        <Svg width={96} height={70} viewBox="0 0 96 70">
          <Rect x={36} y={14} width={24} height={14} rx={4} fill={colors.onDark} />
          <Path d="M10 30l10-22h14l2 22M86 30L76 8H62l-2 22" fill={colors.onDark} />
          <Circle cx={24} cy={46} r={20} fill={colors.onDark} />
          <Circle cx={72} cy={46} r={20} fill={colors.onDark} />
          <Circle cx={24} cy={46} r={12} fill={colors.terracotta} />
          <Circle cx={72} cy={46} r={12} fill={colors.terracotta} />
        </Svg>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Pressable style={styles.ok} onPress={onOk} accessibilityRole="button">
        <Text style={styles.okText}>OK</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.terracotta, paddingHorizontal: 32 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { fontFamily: font.black, fontSize: 22, color: colors.onDark, textAlign: 'center', marginTop: 10 },
  detail: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.onDarkSoft, textAlign: 'center' },
  ok: { height: 54, borderRadius: 999, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  okText: { fontFamily: font.black, fontSize: 16, color: colors.ink },
});
