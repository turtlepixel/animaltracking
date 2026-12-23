import React from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { inviteMessage, referralSlots } from '@/referral';
import { Button } from '@/components/Button';
import { FadeImage } from '@/components/FadeImage';
import { Icon } from '@/components/Icon';
import { colors, font, line } from '@/theme';
import type { ReferralStatus } from '@/types';

/** "Invite 5 friends to unlock The VIP Bracelet" with progress slots. */
export function ReferralCard({
  status,
  codeLink = true,
}: {
  status: ReferralStatus;
  /** Link to enter a friend's code (off on the invite page itself). */ codeLink?: boolean;
}) {
  const reached = status.qualified >= status.goal;
  const title = status.reward_product?.title ?? 'The VIP Bracelet';

  function share() {
    Share.share({ message: inviteMessage(status.code) }).catch(() => {});
  }

  return (
    <View style={styles.edge}>
      <View style={styles.card}>
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              Invite {status.goal} friends to unlock {title}
            </Text>
            <Text style={styles.sub}>A friend counts once they join with your code and claim an animal from a keepsake.</Text>
          </View>
          <View style={styles.thumb}>
            {status.reward_product?.image ? (
              <FadeImage source={{ uri: status.reward_product.image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
            ) : null}
          </View>
        </View>

        <View style={styles.slots}>
          {referralSlots(status.qualified, status.goal).map((on, i) => (
            <View key={i} style={[styles.slot, on && styles.slotOn]}>
              {on ? <Icon name="check" size={16} color={colors.onDark} /> : null}
            </View>
          ))}
        </View>
        <Text style={styles.count}>
          {status.qualified} of {status.goal} friends · {status.invited} joined with your code
        </Text>

        {status.reward ? (
          <Button
            label={`${title} is on its way · View order`}
            variant="secondary"
            onPress={() => status.reward?.order_id && router.push(`/order/${status.reward.order_id}`)}
          />
        ) : reached ? (
          <Button label={`Claim ${title}`} onPress={() => router.push('/checkout?reward=1')} />
        ) : (
          // The main action on the invite page, a quieter one at the end of Ranger.
          <Button label={`Share invite · ${status.code}`} variant={codeLink ? 'secondary' : 'primary'} onPress={share} />
        )}

        {codeLink ? (
          <Text style={styles.link} onPress={() => router.push('/invite')}>
            Have an invite code?
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: line,
    backgroundColor: colors.card,
    padding: 18,
    gap: 12,
  },
  top: { flexDirection: 'row', gap: 14 },
  title: {
    fontFamily: font.display,
    fontSize: 19,
    color: colors.ink,
    lineHeight: 24,
  },
  sub: {
    fontFamily: font.semibold,
    fontSize: 13.5,
    color: colors.inkSoft,
    marginTop: 4,
    lineHeight: 19,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.tan,
  },
  slots: { flexDirection: 'row', gap: 8 },
  slot: {
    flex: 1,
    height: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOn: {
    borderStyle: 'solid',
    borderColor: colors.primaryDark,
    backgroundColor: colors.primary,
  },
  count: { fontFamily: font.bold, fontSize: 13, color: colors.inkSoft },
  link: {
    textAlign: 'center',
    fontFamily: font.extrabold,
    fontSize: 14,
    color: colors.inkSoft,
    paddingVertical: 12,
    marginBottom: -8,
  },
});
