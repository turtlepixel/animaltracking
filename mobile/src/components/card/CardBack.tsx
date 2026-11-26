import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CardEntry } from '@/cardCatalog';
import { FadeImage } from '@/components/FadeImage';
import { IUCN_LABEL, normalizeIucn } from '@/iucn';
import { routeSketchPath } from '@/routeSketch';
import { card, colors, font } from '@/theme';
import type { JourneyPoint, Partner } from '@/types';
import { CARD_RATIO, RARITY_STYLE, SET_STYLE } from './cardStyle';

export interface CardBackData {
  partner: Partner | null;
  trackedBy: string | null;
  route: JourneyPoint[] | null;
}

/** The documentary side: real photo, facts, the route's shape and who tracks it. */
export function CardBack({ entry, width, data }: { entry: CardEntry; width: number; data: CardBackData | null }) {
  const { animal } = entry;
  const species = animal.species;
  const set = SET_STYLE[entry.set];
  const rarity = RARITY_STYLE[animal.rarity ?? 'common'];
  const s = width / 280;
  const photo = animal.hero_image ?? species?.hero_image ?? null;
  const routeW = width - 32 * s;
  const routeH = 52 * s;
  const route = data?.route ? routeSketchPath(data.route, routeW, routeH, 7 * s) : null;
  const iucn = normalizeIucn(species?.iucn_status);

  const facts: [string, string | null | undefined][] = [
    ['Species', species?.scientific_name],
    ['Lives in', species?.habitat],
    ['Eats', species?.diet],
    ['Status', iucn === 'NE' ? null : IUCN_LABEL[iucn]],
  ];

  return (
    <View style={[styles.border, { width, height: width * CARD_RATIO, borderRadius: 18 * s, padding: 9 * s, backgroundColor: set.border }]}>
      <View style={[styles.frame, { borderRadius: 11 * s, padding: 7 * s, gap: 6 * s, backgroundColor: rarity.frame }]}>
        <View style={[styles.photo, { height: 104 * s, borderRadius: 6 * s, borderWidth: 2.5 * s, borderColor: set.border }]}>
          {photo ? <FadeImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        </View>

        <View style={[styles.box, { borderRadius: 6 * s, paddingHorizontal: 9 * s, paddingVertical: 6 * s, gap: 2 * s }]}>
          {facts
            .filter(([, v]) => !!v)
            .map(([k, v]) => (
              <Text key={k} style={[styles.fact, { fontSize: 12 * s, lineHeight: 16.5 * s }]} numberOfLines={1}>
                <Text style={styles.factKey}>{k}  </Text>
                <Text style={k === 'Species' ? styles.latin : undefined}>{v}</Text>
              </Text>
            ))}
          {species?.fun_facts?.[0] ? (
            <Text style={[styles.fun, { fontSize: 11.5 * s, lineHeight: 15.5 * s, marginTop: 3 * s }]} numberOfLines={3}>
              {species.fun_facts[0]}
            </Text>
          ) : null}
        </View>

        <View style={[styles.route, { height: routeH, borderRadius: 6 * s }]}>
          {route ? (
            <Svg width={routeW} height={routeH}>
              <Path d={route} fill="none" stroke={colors.primary} strokeWidth={2.4 * s} strokeLinecap="round" strokeLinejoin="round" />
              <Circle {...endPoint(route)} r={3.6 * s} fill={colors.primary} />
            </Svg>
          ) : (
            <Text style={[styles.routeHint, { fontSize: 11 * s }]}>{data ? 'No route yet' : 'Loading the route…'}</Text>
          )}
        </View>

        <View style={[styles.credit, { borderRadius: 6 * s, paddingHorizontal: 8 * s, paddingVertical: 4 * s }]}>
          {data?.trackedBy ? (
            <Text style={[styles.creditText, { fontSize: 11 * s }]} numberOfLines={1}>
              Tracked by {data.trackedBy}
            </Text>
          ) : null}
          {data?.partner ? (
            <Text style={[styles.creditText, { fontSize: 11 * s }]} numberOfLines={1}>
              Supporting {data.partner.name}
            </Text>
          ) : null}
          {!data?.trackedBy && !data?.partner ? <Text style={[styles.creditText, { fontSize: 11 * s }]}>Real satellite tracking data</Text> : null}
        </View>

        <Text style={[styles.brand, { color: rarity.ink, fontSize: 11 * s, letterSpacing: 2 * s }]}>WANDERWILD</Text>
      </View>
    </View>
  );
}

/** The last point of an "M x y L x y …" path, for the "where it is now" dot. */
function endPoint(d: string): { cx: number; cy: number } {
  const m = d.match(/(-?[\d.]+) (-?[\d.]+)$/);
  return { cx: m ? Number(m[1]) : 0, cy: m ? Number(m[2]) : 0 };
}

const styles = StyleSheet.create({
  border: { overflow: 'hidden' },
  frame: { flex: 1, overflow: 'hidden' },
  photo: { overflow: 'hidden', backgroundColor: colors.sandDim },
  box: { flex: 1, backgroundColor: card.textBox },
  fact: { fontFamily: font.bold, color: colors.inkSoft },
  factKey: { fontFamily: font.bold, color: colors.muted },
  latin: { fontStyle: 'italic' },
  fun: { fontFamily: font.semibold, fontStyle: 'italic', color: colors.inkSoft },
  route: { backgroundColor: card.routeBg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  routeHint: { fontFamily: font.bold, color: colors.muted },
  credit: { backgroundColor: card.plate, alignItems: 'center' },
  creditText: { fontFamily: font.extrabold, color: colors.forest },
  brand: { fontFamily: font.black, textAlign: 'center' },
});
