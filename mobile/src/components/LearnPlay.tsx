import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import { TopicTile } from '@/components/learn/TopicTile';
import { Stars } from '@/components/Stars';
import type { Topic } from '@/learn';
import { colors, font, line } from '@/theme';

const PAD = 18;

/**
 * The "Learn & play" side of the Cards tab: the games, the big-idea topics and
 * the species quizzes you can take next. Everything you collect stays on the
 * "My cards" side.
 */
export function LearnPlay({
  ideas,
  passedTopics,
  quizzes,
  stars,
  badgeTitle,
  badgeCount,
  canBattle,
}: {
  ideas: Topic[];
  passedTopics: Set<string>;
  quizzes: { speciesId: string; name: string; art: string | null }[];
  stars: number;
  /** The newest game badge earned, if any. */
  badgeTitle: string | null;
  badgeCount: number;
  /** Head to head needs a card of your own. */
  canBattle: boolean;
}) {
  return (
    <View>
      <Text style={styles.h2}>Games</Text>
      <View style={styles.games}>
        <Game
          icon="compass"
          tint={colors.primary}
          ink={colors.onDark}
          title="Where next?"
          sub={stars > 0 ? `${stars} star${stars === 1 ? '' : 's'}${badgeTitle ? ` · ${badgeTitle}` : ''}` : 'Guess where real animals travel'}
          right={stars > 0 ? <Stars n={Math.min(3, badgeCount)} size={16} /> : undefined}
          onPress={() => router.push('/play')}
        />
        <Game
          icon="crown"
          tint={colors.gold}
          ink={colors.ink}
          title="Head to head"
          sub={canBattle ? 'Your cards against wild ones, with real tag numbers' : 'Collect your first card to play'}
          onPress={canBattle ? () => router.push('/battle') : () => router.push('/scan')}
        />
      </View>

      {ideas.length > 0 ? (
        <>
          <Text style={styles.h2}>Big ideas</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ideas}>
            {ideas.map((t) => (
              <TopicTile key={t.id} topic={t} passed={passedTopics.has(t.id)} width={150} onPress={() => router.push(`/topic/${t.id}`)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {quizzes.length > 0 ? (
        <>
          <Text style={[styles.h2, { marginBottom: 2 }]}>Quizzes to try</Text>
          <Text style={styles.quizHint}>Pass one to earn that animal's expert seal.</Text>
          <View style={styles.quizzes}>
            {quizzes.map((q) => (
              <Pressable key={q.speciesId} onPress={() => router.push(`/species/${q.speciesId}`)} style={styles.quiz} accessibilityRole="button">
                <View style={styles.quizPicture}>
                  {q.art ? (
                    <FadeImage source={{ uri: q.art }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                  ) : (
                    <Icon name="bulb" size={20} color={colors.goldInk} />
                  )}
                </View>
                <Text style={styles.quizText} numberOfLines={1}>
                  {q.name}
                </Text>
                <Icon name="chevron" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function Game({
  icon,
  tint,
  ink,
  title,
  sub,
  right,
  onPress,
}: {
  icon: IconName;
  tint: string;
  ink: string;
  title: string;
  sub: string;
  right?: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.game} accessibilityRole="button" accessibilityLabel={`${title}: ${sub}`}>
      <View style={[styles.gameIcon, { backgroundColor: tint }]}>
        <Icon name={icon} size={30} color={ink} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.gameTitle}>{title}</Text>
        <Text style={styles.gameSub}>{sub}</Text>
      </View>
      {right ?? <Icon name="chevron" size={18} color={colors.muted} />}
    </Pressable>
  );
}

const card = { backgroundColor: colors.card, borderWidth: 1.5, borderColor: line, borderBottomWidth: 4 } as const;

const styles = StyleSheet.create({
  h2: { fontFamily: font.display, fontSize: 24, color: colors.ink, paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  games: { paddingHorizontal: PAD, gap: 10 },
  game: { ...card, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22 },
  gameIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  gameTitle: { fontFamily: font.display, fontSize: 20, color: colors.ink },
  gameSub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft },
  ideas: { gap: 12, paddingHorizontal: PAD, paddingBottom: 4 },
  quizzes: { paddingHorizontal: PAD, gap: 8 },
  quiz: { ...card, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 9, paddingRight: 14, height: 62, borderRadius: 20 },
  quizText: { flex: 1, fontFamily: font.display, fontSize: 17, color: colors.ink },
  quizPicture: { width: 42, height: 42, borderRadius: 13, overflow: 'hidden', backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  quizHint: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, paddingHorizontal: PAD, marginBottom: 12 },
});
