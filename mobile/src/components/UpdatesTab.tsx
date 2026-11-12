import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { buildUpdates, type UpdateItem } from '@/updates';
import { FadeImage } from '@/components/FadeImage';
import { colors, font, radius } from '@/theme';
import type { JourneyMilestone } from '@/types';

interface Props {
  animalName: string;
  adoptedAt: string | null;
  milestones: JourneyMilestone[];
  funFacts: string[];
}

const LINE_X = 24;

/** The tracking sheet's Updates tab: a dashed timeline, newest first. */
export function UpdatesTab({ animalName, adoptedAt, milestones, funFacts }: Props) {
  const items = useMemo(() => {
    const all = buildUpdates({
      animalName,
      adoptedAt: adoptedAt ?? new Date(0).toISOString(),
      milestones,
      funFacts: adoptedAt ? funFacts : [],
      now: Date.now(),
    });
    // Viewing an animal you don't follow: only its recorded milestones.
    return adoptedAt ? all : all.filter((u) => u.kind === 'milestone');
  }, [animalName, adoptedAt, milestones, funFacts]);

  if (items.length === 0) {
    return <Text style={styles.empty}>No updates yet.</Text>;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.rail} pointerEvents="none">
        <Svg width={4} height="100%">
          <Line x1={2} y1={0} x2={2} y2="100%" stroke={colors.primary} strokeWidth={2} strokeDasharray="6 6" />
        </Svg>
      </View>
      {items.map((u) => (
        <Entry key={u.key} item={u} />
      ))}
    </View>
  );
}

function Entry({ item }: { item: UpdateItem }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <View style={styles.entry}>
      <View style={styles.node}>
        <NodeIcon kind={item.kind} />
      </View>
      <View style={styles.content}>
        <Text style={styles.date}>
          {new Date(item.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
        </Text>
        <Text style={styles.title}>{item.title}</Text>
        {item.body ? <Text style={styles.body}>{item.body}</Text> : null}
        {item.imageUrl && !imageFailed ? (
          <View style={styles.photoCard}>
            <FadeImage source={{ uri: item.imageUrl }} style={styles.photo} resizeMode="cover" onError={() => setImageFailed(true)} />
            {item.credit ? <Text style={styles.credit}>{item.credit}</Text> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function NodeIcon({ kind }: { kind: UpdateItem['kind'] }) {
  if (kind === 'fact') return <Text style={styles.nodeText}>?</Text>;
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      {kind === 'met' ? (
        <Path d="M9 15.5S2 11.2 2 6.6A3.6 3.6 0 019 5a3.6 3.6 0 017 1.6c0 4.6-7 8.9-7 8.9z" fill={colors.onDark} />
      ) : (
        <>
          <Path d="M9 16s5.5-5.2 5.5-9.2a5.5 5.5 0 00-11 0C3.5 10.8 9 16 9 16z" fill={colors.onDark} />
          <Circle cx={9} cy={6.8} r={2} fill={colors.primary} />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 18, paddingRight: 22 },
  rail: { position: 'absolute', left: LINE_X - 2, top: 0, bottom: 0 },
  entry: { flexDirection: 'row', marginBottom: 28 },
  node: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginLeft: LINE_X - 17,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeText: { fontFamily: font.black, fontSize: 15, color: colors.onDark },
  content: { flex: 1, marginLeft: 14 },
  date: { fontFamily: font.bold, fontSize: 12, color: colors.muted, marginTop: 7 },
  title: { fontFamily: font.black, fontSize: 20, color: colors.primary, marginTop: 4 },
  body: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 22, color: colors.inkSoft, marginTop: 6 },
  photoCard: {
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderRadius: radius.sm,
    transform: [{ rotate: '-2deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  photo: { width: 230, height: 160, borderRadius: 8 },
  credit: { fontFamily: font.semibold, fontSize: 10.5, color: colors.muted, marginTop: 5 },
  empty: { fontFamily: font.semibold, fontSize: 14, color: colors.muted, textAlign: 'center', padding: 30 },
});
