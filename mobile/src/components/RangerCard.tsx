import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Chip } from '@/components/Chip';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { card, colors, font } from '@/theme';

/**
 * Your own card, framed in gold like the animals' cards: your newest animal,
 * your name, and whether the collection is saved. Opens Edit profile.
 */
export function RangerCard({
  name,
  joined,
  cards,
  photo,
  email,
  onPress,
}: {
  name: string;
  joined: string | null;
  cards: number;
  photo: string | null;
  /** The linked email, or null for a guest account. */
  email: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name}. Edit profile`} style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}>
      <LinearGradient
        colors={[card.frame.rare, card.frameShine.rare, card.frame.rare]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.frame}
      >
        <View style={styles.face}>
          <View style={styles.photo}>
            {photo ? <FadeImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Icon name="compass" size={40} color={colors.onDark} />}
          </View>
          <View style={styles.body}>
            <Text style={styles.kicker}>Ranger card</Text>
            <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {name}
            </Text>
            <Text style={styles.meta} numberOfLines={2}>
              {cards} {cards === 1 ? 'card' : 'cards'}
              {joined ? ` · ${joined}` : ''}
            </Text>
            <Chip size="sm" icon="shield" tone={email ? 'forest' : 'danger'} label={email ?? 'Guest, not saved yet'} style={{ marginTop: 8, maxWidth: '100%' }} />
          </View>
          <Icon name="chevron" size={20} color={colors.inkSoft} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 26, padding: 6, borderBottomWidth: 4, borderBottomColor: colors.goldDeep },
  face: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 20, backgroundColor: colors.card },
  photo: { width: 92, height: 116, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  kicker: { fontFamily: font.extrabold, fontSize: 13, color: colors.goldInk },
  name: { fontFamily: font.display, fontSize: 27, color: colors.ink },
  meta: { fontFamily: font.semibold, fontSize: 13.5, lineHeight: 18, color: colors.inkSoft },
});
