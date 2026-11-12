import React from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { inviteMessage, referralSlots } from '@/referral';
import { FadeImage } from '@/components/FadeImage';
import { colors, font, radius } from '@/theme';
import type { ReferralStatus } from '@/types';

/** "Invite 5 friends to unlock The VIP Bracelet" with progress slots. */
export function ReferralCard({ status }: { status: ReferralStatus }) {
  const reached = status.qualified >= status.goal;
  const title = status.reward_product?.title ?? 'The VIP Bracelet';

  function share() {
    Share.share({ message: inviteMessage(status.code) }).catch(() => {});
  }

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            Invite {status.goal} friends to unlock {title}
          </Text>
          <Text style={styles.sub}>
            A friend counts once they join with your code and claim an animal from a keepsake.
          </Text>
        </View>
        <View style={styles.thumb}>
          {status.reward_product?.image ? <FadeImage source={{ uri: status.reward_product.image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" /> : null}
        </View>
      </View>

      <View style={styles.slots}>
        {referralSlots(status.qualified, status.goal).map((on, i) => (
          <View key={i} style={[styles.slot, on && styles.slotOn]}>
            {on ? (
              <Svg width={14} height={12} viewBox="0 0 14 12">
                <Path d="M1.5 6.5l3.5 3.5 7.5-8" fill="none" stroke={colors.onDark} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            ) : null}
          </View>
        ))}
      </View>
      <Text style={styles.count}>
        {status.qualified} of {status.goal} friends · {status.invited} joined with your code
      </Text>

      {status.reward ? (
        <Pressable style={styles.btnGhost} onPress={() => status.reward?.order_id && router.push(`/order/${status.reward.order_id}`)}>
          <Text style={styles.btnGhostText}>{title} is on its way · View order</Text>
        </Pressable>
      ) : reached ? (
        <Pressable style={styles.btn} onPress={() => router.push('/checkout?reward=1')}>
          <Text style={styles.btnText}>Claim {title}</Text>
        </Pressable>
      ) : (
        <Pressable style={styles.btn} onPress={share}>
          <Text style={styles.btnText}>Share invite · {status.code}</Text>
        </Pressable>
      )}

      <Text style={styles.link} onPress={() => router.push('/invite')}>
        Have an invite code?
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, backgroundColor: colors.night2, padding: 18, gap: 12 },
  top: { flexDirection: 'row', gap: 14 },
  title: { fontFamily: font.black, fontSize: 17, color: colors.onDark, lineHeight: 22 },
  sub: { fontFamily: font.semibold, fontSize: 12.5, color: colors.onDarkFaint, marginTop: 4, lineHeight: 18 },
  thumb: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.night3 },
  slots: { flexDirection: 'row', gap: 8 },
  slot: { flex: 1, height: 30, borderRadius: radius.sm, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.onDarkFaint, alignItems: 'center', justifyContent: 'center' },
  slotOn: { borderStyle: 'solid', borderColor: colors.gold, backgroundColor: colors.primary },
  count: { fontFamily: font.bold, fontSize: 12, color: colors.onDarkSoft },
  btn: { height: 48, borderRadius: radius.pill, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  btnGhost: { height: 48, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  btnGhostText: { fontFamily: font.black, fontSize: 14, color: colors.gold },
  link: { textAlign: 'center', fontFamily: font.extrabold, fontSize: 13, color: colors.onDarkSoft, paddingVertical: 2 },
});
