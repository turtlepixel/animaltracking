import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CardEntry } from '@/cardCatalog';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import { colors, font, line } from '@/theme';
import { formatDistance } from '@/units';
import { CardShell, HabitatTag, Medallion } from './cardParts';
import { CARD_RATIO, RARITY_STYLE, SET_STYLE } from './cardStyle';

export type BackSection = 'notes' | 'tracked' | 'photo';

/**
 * The documentary side: the real photo, then three rows that open the details
 * in a drawer (species notes, who tracks it) or jump to the journey. Kept short
 * on purpose: the long text lives in the drawers, so nothing gets cut off.
 */
export function CardBack({
  entry,
  width,
  onOpen,
  onRoute,
}: {
  entry: CardEntry;
  width: number;
  onOpen?: (section: BackSection) => void;
  onRoute?: () => void;
}) {
  const { units } = usePrefs();
  const { animal } = entry;
  const set = SET_STYLE[entry.set];
  const rarity = RARITY_STYLE[animal.rarity ?? 'common'];
  const s = width / 300;
  const photo = animal.hero_image ?? animal.species?.hero_image ?? null;

  return (
    <CardShell set={set} rarity={rarity} width={width} height={width * CARD_RATIO} s={s} border={11}>
      <Pressable style={{ flex: 55 }} onPress={() => onOpen?.('photo')} accessibilityRole="imagebutton" accessibilityLabel={`Photo of ${animal.name}`}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.night3 }]} />
        {photo ? <FadeImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        <View style={{ position: 'absolute', top: 10 * s, left: 10 * s }}>
          <HabitatTag set={set} s={s * 1.2} />
        </View>
        <View style={{ position: 'absolute', top: 8 * s, right: 8 * s }}>
          <Medallion rarity={rarity} size={40 * s} />
        </View>
      </Pressable>

      <View style={[styles.rows, { flex: 45, padding: 8 * s, gap: 7 * s }]}>
        <Row s={s} icon="book" label="Species notes" onPress={() => onOpen?.('notes')} />
        <Row s={s} icon="route" label={`Route · ${formatDistance(animal.total_km ?? 0, units)}`} onPress={onRoute} />
        <Row s={s} icon="satellite" label="Tracked by" onPress={() => onOpen?.('tracked')} />
      </View>
    </CardShell>
  );
}

function Row({ s, icon, label, onPress }: { s: number; icon: IconName; label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ flex: 1 }}>
      {({ pressed }) => (
        <View style={[styles.rowEdge, { borderRadius: 16 * s, paddingTop: pressed ? 2 : 0 }]}>
          <View style={[styles.row, { borderRadius: 16 * s, paddingHorizontal: 12 * s, gap: 10 * s, marginBottom: pressed ? 1 : 3 }]}>
            <Icon name={icon} size={22 * s} color={colors.ink} />
            <Text style={[styles.rowText, { fontSize: 16.5 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {label}
            </Text>
            <Icon name="chevron" size={20 * s} color={colors.ink} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { backgroundColor: colors.cream, borderTopWidth: 2, borderTopColor: colors.gold },
  rowEdge: { flex: 1, backgroundColor: line },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1.5, borderColor: line },
  rowText: { flex: 1, fontFamily: font.display, color: colors.ink },
});
