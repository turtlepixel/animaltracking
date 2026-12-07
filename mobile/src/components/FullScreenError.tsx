import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { colors, font } from '@/theme';

/** A blocking error: what happened, and one way out (plus an optional second). */
export function FullScreenError({
  title,
  detail,
  onOk,
  okLabel = 'OK',
  secondary,
}: {
  title: string;
  detail?: string;
  onOk(): void;
  okLabel?: string;
  secondary?: { label: string; onPress(): void };
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.body}>
        <View style={styles.icon}>
          <Icon name="info" size={40} color={colors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <View style={{ gap: 12 }}>
        <Button label={okLabel} onPress={onOk} />
        {secondary ? <Button label={secondary.label} variant="secondary" onPress={secondary.onPress} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: 18 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 12 },
  icon: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 30, color: colors.ink, textAlign: 'center', marginTop: 8 },
  detail: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft, textAlign: 'center' },
});
