import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fillArt, SCENES } from '@/components/art/assets';
import { FadeImage } from '@/components/FadeImage';
import { Icon, type IconName } from '@/components/Icon';
import type { Topic } from '@/learn';
import { colors, font } from '@/theme';
import { ExpertSeal } from './ExpertSeal';
import { toneColors } from './tone';

/** A topic page's tile: its painting, else its habitat's scene, else a coloured tile with its icon. */
export function TopicTile({ topic, passed, width, onPress }: { topic: Topic; passed: boolean; width: number; onPress: () => void }) {
  const t = toneColors(topic.tone);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${topic.title}${passed ? ', expert sticker earned' : ''}`}>
      {({ pressed }) => (
        <View style={[styles.edge, { width, backgroundColor: t.deep, paddingTop: pressed ? 2 : 0, paddingBottom: pressed ? 2 : 4 }]}>
          <View style={[styles.tile, { borderColor: t.main }]}>
            <View style={[styles.picture, { height: width * 0.62, backgroundColor: t.tint }]}>
              {topic.heroImage ? (
                <FadeImage source={{ uri: topic.heroImage }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : topic.biome ? (
                <Image source={SCENES[topic.biome]} style={fillArt} resizeMode="cover" />
              ) : (
                <Icon name={topic.icon as IconName} size={width * 0.3} color={t.main} />
              )}
              {passed ? (
                <View style={styles.seal}>
                  <ExpertSeal size={26} />
                </View>
              ) : null}
            </View>
            <View style={styles.plate}>
              <Text style={styles.title} numberOfLines={2}>
                {topic.title}
              </Text>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 22 },
  tile: { borderRadius: 22, borderWidth: 2, backgroundColor: colors.card, overflow: 'hidden' },
  picture: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  seal: { position: 'absolute', top: 6, right: 6 },
  // Two lines reserved so tiles in a row line up.
  plate: { padding: 10, minHeight: 58, justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 15.5, lineHeight: 19, color: colors.ink },
});
