import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CardEntry } from '@/cardCatalog';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import { routeSketchPath } from '@/routeSketch';
import { colors, font, line } from '@/theme';
import type { JourneyPoint } from '@/types';
import { formatDistance } from '@/units';
import { CardShell, HabitatTag, Medallion } from './cardParts';
import { CARD_RATIO, RARITY_STYLE, SET_STYLE } from './cardStyle';

export type BackSection = 'notes' | 'stats' | 'photo';

/**
 * The documentary side: the real photo, then three rows that open the details
 * in a drawer (species notes, battle stats) or jump to the journey. The
 * study's credit lives on the tracking screen's About tab. Kept short
 * on purpose: the long text lives in the drawers, so nothing gets cut off.
 */
export function CardBack({
  entry,
  width,
  route,
  onOpen,
  onRoute,
}: {
  entry: CardEntry;
  width: number;
  /** The track, for the little route drawing; empty until it has loaded. */
  route?: JourneyPoint[];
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
      <Pressable
        style={{ flex: 55 }}
        onPress={() => onOpen?.('photo')}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Photo of ${animal.name}`}
      >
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
        <Row
          s={s}
          icon="route"
          label={`Route · ${formatDistance(animal.total_km ?? 0, units)}`}
          onPress={onRoute}
          extra={<RouteSketch points={route ?? []} s={s} />}
        />
        <Row s={s} icon="crown" label="Battle stats" onPress={() => onOpen?.('stats')} />
      </View>
    </CardShell>
  );
}

/** The journey's real shape in miniature, with a dot where the animal is now. */
function RouteSketch({ points, s }: { points: JourneyPoint[]; s: number }) {
  const w = 56 * s;
  const h = 28 * s;
  const d = routeSketchPath(points, w, h, 4 * s);
  if (!d) return null;
  const [x, y] = d
    .slice(d.lastIndexOf('L') + 1)
    .split(' ')
    .map(Number);
  return (
    <Svg width={w} height={h}>
      <Path d={d} fill="none" stroke={colors.primary} strokeWidth={2 * s} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={x} cy={y} r={3 * s} fill={colors.ink} />
    </Svg>
  );
}

function Row({ s, icon, label, onPress, extra }: { s: number; icon: IconName; label: string; onPress?: () => void; extra?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ flex: 1 }}>
      {({ pressed }) => (
        <View style={[styles.rowEdge, { borderRadius: 16 * s, paddingTop: pressed ? 2 : 0 }]}>
          <View style={[styles.row, { borderRadius: 16 * s, paddingHorizontal: 12 * s, gap: 10 * s, marginBottom: pressed ? 1 : 3 }]}>
            <Icon name={icon} size={22 * s} color={colors.ink} />
            <Text style={[styles.rowText, { fontSize: 16.5 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {label}
            </Text>
            {extra}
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
