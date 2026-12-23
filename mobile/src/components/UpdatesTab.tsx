import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Chip, type ChipTone } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { usePrefs } from '@/prefs';
import type { Stop } from '@/stops';
import { colors, font } from '@/theme';
import { formatDays, formatDistance } from '@/units';
import { buildUpdates } from '@/updates';

interface Props {
  /** Shown above the timeline, e.g. today's replay news. */
  header?: React.ReactNode;
  animalName: string;
  adoptedAt: string | null;
  /** The journey's numbered stops; the same numbers are on the map pins. */
  stops: Stop[];
  selected: number | null;
  onSelect(stop: Stop): void;
  funFacts: string[];
  /** Colour family for the distance chips (the animal's habitat). */
  tone?: ChipTone;
}

type Entry =
  | { kind: 'stop'; key: string; at: number; stop: Stop }
  | { kind: 'note'; key: string; at: number; icon: IconName; title: string; body: string | null };

/**
 * The tracking sheet's Updates tab: the journey's stops, newest first, as a
 * numbered timeline matching the map pins. Tapping a stop flies the map to it
 * and opens its story. The day you met the animal and weekly species facts sit
 * between the stops as small notes.
 */
export function UpdatesTab({ animalName, adoptedAt, stops, selected, onSelect, funFacts, tone = 'ocean', header }: Props) {
  const { units } = usePrefs();
  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = stops.map((stop) => ({ kind: 'stop', key: `s${stop.n}`, at: stop.t, stop }));
    // Viewing an animal you don't follow: just its journey.
    if (adoptedAt) {
      for (const u of buildUpdates({ animalName, adoptedAt, milestones: [], funFacts, now: Date.now() })) {
        out.push({ kind: 'note', key: u.key, at: u.at, icon: u.kind === 'met' ? 'starFill' : 'bulb', title: u.title, body: u.body });
      }
    }
    return out.sort((a, b) => b.at - a.at);
  }, [stops, adoptedAt, animalName, funFacts]);

  if (entries.length === 0) {
    return <Text style={styles.empty}>No stops on this journey yet. New ones appear here as the tag reports in.</Text>;
  }

  return (
    <View style={styles.wrap}>
      {header}
      {entries.map((e, i) => {
        const last = i === entries.length - 1;
        return e.kind === 'stop' ? (
          <StopRow
            key={e.key}
            stop={e.stop}
            on={selected === e.stop.n}
            last={last}
            onPress={() => onSelect(e.stop)}
            leg={
              e.stop.kmFromPrev != null && e.stop.daysFromPrev != null
                ? `${formatDistance(e.stop.kmFromPrev, units)} in ${formatDays(e.stop.daysFromPrev)}`
                : null
            }
            tone={tone}
          />
        ) : (
          <NoteRow key={e.key} icon={e.icon} title={e.title} body={e.body} at={e.at} last={last} />
        );
      })}
    </View>
  );
}

function StopRow({
  stop,
  on,
  last,
  leg,
  tone,
  onPress,
}: {
  stop: Stop;
  on: boolean;
  last: boolean;
  leg: string | null;
  tone: ChipTone;
  onPress(): void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`Stop ${stop.n}: ${stop.title}`}
    >
      <View style={styles.row}>
        <View style={styles.rail}>
          <View style={[styles.node, on && styles.nodeOn]}>
            <Text style={styles.nodeText}>{stop.n}</Text>
          </View>
          {!last ? <Dots /> : null}
        </View>
        <View style={[styles.card, on && styles.cardOn]}>
          <Text style={styles.title}>{stop.title}</Text>
          <Text style={styles.meta}>
            Day {stop.day} · {shortDate(stop.t)}
            {stop.place ? ` · ${stop.place}` : ''}
          </Text>
          {leg ? <Chip icon="wave" label={leg} tone={tone} size="sm" style={{ marginTop: 6 }} /> : null}
          {on && stop.description ? <Text style={styles.body}>{stop.description}</Text> : null}
          {on && stop.imageUrl && !imageFailed ? (
            <View style={styles.photoCard}>
              <FadeImage source={{ uri: stop.imageUrl }} style={styles.photo} resizeMode="cover" onError={() => setImageFailed(true)} />
              {stop.credit ? <Text style={styles.credit}>{stop.credit}</Text> : null}
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function NoteRow({ icon, title, body, at, last }: { icon: IconName; title: string; body: string | null; at: number; last: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={styles.noteNode}>
          <Icon name={icon} size={14} color={colors.goldInk} />
        </View>
        {!last ? <Dots /> : null}
      </View>
      <View style={styles.note}>
        <Text style={styles.noteMeta}>{shortDate(at)}</Text>
        <Text style={styles.noteTitle}>{title}</Text>
        {body ? <Text style={styles.noteBody}>{body}</Text> : null}
      </View>
    </View>
  );
}

/** A dotted connector between timeline nodes (Android can't draw one-sided dotted borders). */
function Dots() {
  return (
    <View style={styles.dots}>
      {Array.from({ length: 24 }, (_, i) => (
        <View key={i} style={styles.dot} />
      ))}
    </View>
  );
}

function shortDate(t: number) {
  return new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

const NODE = 36;

const styles = StyleSheet.create({
  wrap: { paddingTop: 14, paddingHorizontal: 16 },
  row: { flexDirection: 'row', gap: 10 },
  rail: { width: NODE, alignItems: 'center' },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  nodeOn: { backgroundColor: colors.ink },
  nodeText: { fontFamily: font.display, fontSize: 17, color: colors.onDark },
  dots: { flex: 1, alignItems: 'center', gap: 5, overflow: 'hidden', paddingVertical: 5, minHeight: 16 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary },
  card: { flex: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginBottom: 8, borderWidth: 1.5, borderColor: 'transparent' },
  cardOn: { backgroundColor: colors.primaryTint, borderColor: colors.primary },
  title: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  meta: { fontFamily: font.semibold, fontSize: 14.5, color: colors.inkSoft, marginTop: 1 },
  body: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.inkSoft, marginTop: 8 },
  photoCard: { marginTop: 10, alignSelf: 'flex-start', backgroundColor: colors.card, padding: 5, borderRadius: 14 },
  photo: { width: 220, height: 150, borderRadius: 10 },
  credit: { fontFamily: font.semibold, fontSize: 10.5, color: colors.muted, marginTop: 4 },
  noteNode: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  note: { flex: 1, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 8 },
  noteMeta: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted },
  noteTitle: { fontFamily: font.title, fontSize: 16, color: colors.inkSoft },
  noteBody: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: 2 },
  empty: { fontFamily: font.semibold, fontSize: 14, color: colors.muted, textAlign: 'center', padding: 30, lineHeight: 20 },
});
