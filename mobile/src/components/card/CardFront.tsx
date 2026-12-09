import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cardLine, formatCardNo, liveStatus, type CardEntry } from '@/cardCatalog';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import { colors, font, habitat, line as hairline } from '@/theme';
import { formatDistance } from '@/units';
import { CardArt } from './CardArt';
import { ExpertSeal } from '@/components/learn/ExpertSeal';
import { CardShell, HabitatTag, Medallion } from './cardParts';
import { HoloSweep } from './HoloSweep';
import { CARD_RATIO, MINI_RATIO, RARITY_STYLE, SET_STYLE } from './cardStyle';

export type CardSize = 'mini' | 'full';
/** What a grid card shows under its name: travel stats (home) or the species (set page). */
export type MiniDetail = 'stats' | 'species';

/**
 * The front of an owned card. Full size (the card screen): painted art with the
 * name pill, then a panel with the species, one real line about the animal,
 * three stat chips and the collector number. Mini (grids): art with the habitat
 * tag and rarity medallion, then a name plate.
 */
export function CardFront({
  entry,
  width,
  size,
  detail = 'stats',
  expert = false,
}: {
  entry: CardEntry;
  width: number;
  size: CardSize;
  detail?: MiniDetail;
  /** You passed this species' quiz: show the expert sticker on the art. */
  expert?: boolean;
}) {
  return size === 'full' ? (
    <FullFront entry={entry} width={width} expert={expert} />
  ) : (
    <MiniFront entry={entry} width={width} detail={detail} expert={expert} />
  );
}

function FullFront({ entry, width, expert }: { entry: CardEntry; width: number; expert: boolean }) {
  const { units } = usePrefs();
  const { animal } = entry;
  const set = SET_STYLE[entry.set];
  const rarity = RARITY_STYLE[animal.rarity ?? 'common'];
  const s = width / 300; // designed at 300 wide
  const active = liveStatus(animal) === 'active';
  const story = cardLine(animal) ?? `Tracked by satellite since ${animal.tagged_on ? new Date(animal.tagged_on).getFullYear() : 'its tagging'}.`;

  return (
    <CardShell set={set} rarity={rarity} width={width} height={width * CARD_RATIO} s={s} border={11}>
      <View style={{ flex: 56 }}>
        <CardArt entry={entry} glyphSize={150 * s} />
        <View style={{ position: 'absolute', top: 10 * s, left: 10 * s, right: 10 * s }}>
          <HabitatTag set={set} s={s} name={animal.name} starred={rarity.starred} />
        </View>
        {animal.rarity === 'legendary' ? <HoloSweep width={width} /> : null}
        {expert ? (
          <View style={{ position: 'absolute', bottom: 10 * s, right: 10 * s }}>
            <ExpertSeal size={40 * s} />
          </View>
        ) : null}
      </View>

      <View style={[styles.panel, { flex: 44, paddingHorizontal: 12 * s, paddingTop: 10 * s, paddingBottom: 8 * s, gap: 6 * s }]}>
        <Text style={[styles.type, { fontSize: 17 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          {animal.species?.common_name ?? 'Wild animal'} · {set.label}
        </Text>
        <Text style={[styles.story, { fontSize: 12.5 * s, lineHeight: 17 * s }]} numberOfLines={2}>
          {story}
        </Text>
        <View style={[styles.stats, { gap: 6 * s }]}>
          <StatChip s={s} icon="pin" value={formatDistance(animal.total_km ?? 0, units)} bg={habitat.ocean.tint} />
          <StatChip s={s} icon="calendar" value={`${animal.total_days ?? 0} days`} bg={habitat.savanna.tint} />
          <StatChip s={s} icon="signal" value={active ? 'Active' : 'Quiet'} bg={active ? habitat.forest.tint : habitat.other.tint} />
        </View>
        <View style={[styles.footer, { gap: 6 * s }]}>
          <Text style={[styles.footerText, { fontSize: 12.5 * s }]}>
            {set.label} · {formatCardNo(entry.no, entry.total)} ·
          </Text>
          <View style={[styles.rarityChip, { backgroundColor: rarity.frame, paddingHorizontal: 9 * s, height: 22 * s }]}>
            <Text style={[styles.rarityText, { color: rarity.ink, fontSize: 12 * s }]}>{rarity.label}</Text>
          </View>
        </View>
      </View>
    </CardShell>
  );
}

function StatChip({ s, icon, value, bg }: { s: number; icon: 'pin' | 'calendar' | 'signal'; value: string; bg: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: bg, height: 30 * s, gap: 4 * s, paddingHorizontal: 6 * s }]}>
      <Icon name={icon} size={15 * s} color={colors.ink} />
      <Text style={[styles.statText, { fontSize: 13 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
    </View>
  );
}

function MiniFront({ entry, width, detail, expert }: { entry: CardEntry; width: number; detail: MiniDetail; expert: boolean }) {
  const { units } = usePrefs();
  const { animal } = entry;
  const set = SET_STYLE[entry.set];
  const rarity = RARITY_STYLE[animal.rarity ?? 'common'];
  const s = width / 160; // designed at 160 wide
  return (
    <View style={{ width, height: width * MINI_RATIO }}>
      <CardShell set={set} rarity={rarity} width={width} height={width * MINI_RATIO} s={s} border={5}>
        <View style={{ flex: 1 }}>
          <CardArt entry={entry} glyphSize={80 * s} />
          <View style={{ position: 'absolute', top: 6 * s, left: 6 * s }}>
            <HabitatTag set={set} s={s * 0.92} />
          </View>
          {animal.rarity === 'legendary' ? <HoloSweep width={width} /> : null}
          {expert ? (
            <View style={{ position: 'absolute', bottom: 5 * s, right: 5 * s }}>
              <ExpertSeal size={24 * s} />
            </View>
          ) : null}
        </View>
        <View style={[styles.plate, { paddingTop: 5 * s, paddingBottom: 6 * s, paddingHorizontal: 6 * s, gap: 4 * s }]}>
          <Text style={[styles.miniName, { fontSize: 17 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {animal.name}
          </Text>
          {detail === 'species' ? (
            <Text style={[styles.miniSpecies, { fontSize: 11.5 * s }]} numberOfLines={1}>
              {animal.species?.common_name ?? 'Wild animal'}
            </Text>
          ) : (
            <View style={[styles.miniStats, { gap: 4 * s }]}>
              <MiniStat s={s} icon="pin" value={formatDistance(animal.total_km ?? 0, units)} />
              <MiniStat s={s} icon="calendar" value={`${animal.total_days ?? 0} days`} />
            </View>
          )}
        </View>
      </CardShell>
      {/* The medallion overlaps the corner, like a seal on the card. */}
      <View style={{ position: 'absolute', top: -4 * s, right: -4 * s }}>
        <Medallion rarity={rarity} size={30 * s} />
      </View>
    </View>
  );
}

function MiniStat({ s, icon, value }: { s: number; icon: 'pin' | 'calendar'; value: string }) {
  return (
    <View style={[styles.miniStat, { height: 20 * s, gap: 3 * s, paddingHorizontal: 4 * s }]}>
      <Icon name={icon} size={11 * s} color={colors.ink} />
      <Text style={[styles.miniStatText, { fontSize: 10.5 * s }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.card, borderTopWidth: 2, borderTopColor: colors.gold, justifyContent: 'space-between' },
  type: { fontFamily: font.display, color: colors.ink, textAlign: 'center' },
  story: { fontFamily: font.semibold, fontStyle: 'italic', color: colors.inkSoft, textAlign: 'center' },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  statText: { fontFamily: font.display, color: colors.ink, flexShrink: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  footerText: { fontFamily: font.extrabold, color: colors.inkSoft },
  rarityChip: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  rarityText: { fontFamily: font.display },
  plate: { backgroundColor: colors.card, borderTopWidth: 1.5, borderTopColor: colors.gold, alignItems: 'center' },
  miniName: { fontFamily: font.display, color: colors.ink, textAlign: 'center' },
  miniSpecies: { fontFamily: font.semibold, fontStyle: 'italic', color: colors.inkSoft },
  miniStats: { flexDirection: 'row', alignSelf: 'stretch' },
  miniStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: colors.tan,
    borderWidth: 1,
    borderColor: hairline,
  },
  miniStatText: { fontFamily: font.extrabold, color: colors.ink, flexShrink: 1 },
});
