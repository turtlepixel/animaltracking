import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { RoundButton } from '@/components/RoundButton';
import { claimReferralReward, createPayment, getMyReferrals, getProducts, quoteCart, type CartQuote } from '@/api';
import { useCart } from '@/cart';
import { reconcileCart } from '@/cartState';
import { money } from '@/format';
import { useKeyboardPadding } from '@/keyboard';
import { colors, font, line } from '@/theme';
import type { Product } from '@/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  email: string;
  name: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postal: string;
  country: string;
}

const EMPTY_FORM: FormState = {
  email: '',
  name: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postal: '',
  country: '',
};

export default function Checkout() {
  // reward=1: claim the free VIP Bracelet from the invite programme instead of
  // paying for the cart. Same address form; the server checks eligibility.
  const { reward } = useLocalSearchParams<{ reward?: string }>();
  const isReward = reward === '1';
  const [rewardTitle, setRewardTitle] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const cart = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [removedNotice, setRemovedNotice] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => {});
    if (isReward) {
      getMyReferrals()
        .then((r) => setRewardTitle(r.reward_product?.title ?? 'The VIP Bracelet'))
        .catch(() => setRewardTitle('The VIP Bracelet'));
    }
  }, [isReward]);

  // Re-quote whenever the cart changes. Totals shown here come only from the
  // server; the client never prices anything it sends.
  const cartKey = JSON.stringify(cart.items);
  useEffect(() => {
    if (isReward || cart.items.length === 0) {
      setQuote(null);
      return;
    }
    let active = true;
    setQuoteError('');
    quoteCart(cart.items)
      .then((q) => {
        if (!active) return;
        if (q.invalid_product_ids.length > 0 || (q.invalid_lines?.length ?? 0) > 0) {
          const { items, removed } = reconcileCart(cart.items, q.invalid_product_ids, q.invalid_lines);
          setRemovedNotice(removed);
          cart.replace(items); // triggers a fresh quote for the remaining lines
          return;
        }
        setQuote(q);
      })
      .catch((e) => active && setQuoteError(e instanceof Error ? e.message : 'Could not price your cart.'));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  function setField(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.name.trim()) next.name = 'Enter the recipient name.';
    if (!form.line1.trim()) next.line1 = 'Enter the street address.';
    if (!form.city.trim()) next.city = 'Enter a city.';
    if (!form.postal.trim()) next.postal = 'Enter a postal code.';
    if (!form.country.trim()) next.country = 'Enter a country.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onPay() {
    if (!isReward && (!quote || cart.items.length === 0)) return;
    if (!validate()) return;
    setServerError('');
    setSubmitting(true);
    const address = {
      name: form.name.trim(),
      line1: form.line1.trim(),
      line2: form.line2.trim() || null,
      city: form.city.trim(),
      region: form.region.trim() || null,
      postal: form.postal.trim(),
      country: form.country.trim(),
    };
    try {
      if (isReward) {
        const r = await claimReferralReward(form.email.trim(), address);
        router.replace(`/order/${r.order_id}`);
        return;
      }
      const result = await createPayment(cart.items, form.email.trim(), address);
      router.replace({ pathname: '/pay', params: { url: result.payment_url, orderId: result.order_id } });
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Something went wrong starting checkout.');
    } finally {
      setSubmitting(false);
    }
  }

  const currency = quote?.currency ?? 'EUR';
  const amount = (cents: number | undefined) => (cents == null ? '…' : money(cents, currency));

  return (
    <View style={styles.fill}>
      <ScrollView
        ref={kb.scrollRef}
        contentContainerStyle={{
          padding: 18,
          paddingTop: insets.top + 10,
          paddingBottom: insets.bottom + 40 + kb.pad,
          gap: 18,
        }}
        keyboardShouldPersistTaps="handled"
        onScroll={kb.onScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.headerRow}>
          <RoundButton icon="back" accessibilityLabel="Back" onPress={() => router.back()} />
          <Text style={styles.h1} numberOfLines={1} adjustsFontSizeToFit>
            {isReward ? 'Claim your reward' : 'Checkout'}
          </Text>
        </View>

        {removedNotice > 0 ? (
          <Text style={styles.notice}>
            {removedNotice === 1 ? 'An item is' : `${removedNotice} items are`} no longer available and {removedNotice === 1 ? 'was' : 'were'} removed
            from your cart.
          </Text>
        ) : null}

        {isReward ? (
          <View style={styles.edge}>
            <View style={styles.card}>
              <View style={styles.summaryRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryTitle}>{rewardTitle ?? '…'}</Text>
                  <Text style={styles.summarySub}>Your invite-friends reward</Text>
                </View>
                <Text style={styles.grandValue}>Free</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>Shipping</Text>
                <Text style={styles.totalsValue}>Free</Text>
              </View>
            </View>
          </View>
        ) : cart.items.length === 0 ? (
          <View style={styles.edge}>
            <View style={styles.card}>
              <Text style={styles.summaryTitle}>Your cart is empty</Text>
              <Button label="Go to the shop" onPress={() => router.replace('/shop')} style={{ marginTop: 8 }} />
            </View>
          </View>
        ) : (
          <View style={styles.edge}>
            <View style={styles.card}>
              {cart.items.map((l) => {
                const p = byId.get(l.product_id);
                return (
                  <View key={`${l.product_id}-${l.variant ?? ''}`} style={styles.summaryRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.summaryTitle}>{p?.title ?? 'Item'}</Text>
                      {l.variant ? <Text style={styles.summarySub}>Colour: {l.variant}</Text> : null}
                      <Text style={styles.summarySub}>Quantity {l.qty}</Text>
                    </View>
                  </View>
                );
              })}
              <View style={styles.divider} />
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>Subtotal</Text>
                <Text style={styles.totalsValue}>{amount(quote?.subtotal_cents)}</Text>
              </View>
              <View style={styles.totalsRow}>
                <Text style={styles.totalsLabel}>Shipping</Text>
                <Text style={styles.totalsValue}>{quote ? (quote.shipping_cents === 0 ? 'Free' : money(quote.shipping_cents, currency)) : '…'}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.totalsRow}>
                <Text style={styles.grandLabel}>Total</Text>
                <Text style={styles.grandValue}>{amount(quote?.total_cents)}</Text>
              </View>
              {quoteError ? <Text style={styles.serverError}>{quoteError}</Text> : null}
            </View>
          </View>
        )}

        {/* Nothing to fill in until there is something to order. */}
        {isReward || cart.items.length > 0 ? (
          <>
            <View style={{ gap: 14 }}>
              <Text style={styles.sectionLabel}>Contact</Text>
              <Input
                label="Email"
                value={form.email}
                onChangeText={(v) => setField('email', v)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="you@example.com"
                error={errors.email}
                {...kb.field('email')}
              />
            </View>

            <View style={{ gap: 14 }}>
              <Text style={styles.sectionLabel}>Shipping address</Text>
              <Input label="Full name" value={form.name} onChangeText={(v) => setField('name', v)} error={errors.name} {...kb.field('name')} />
              <Input label="Address line 1" value={form.line1} onChangeText={(v) => setField('line1', v)} error={errors.line1} {...kb.field('line1')} />
              <Input label="Address line 2 (optional)" value={form.line2} onChangeText={(v) => setField('line2', v)} {...kb.field('line2')} />
              <View style={styles.row2}>
                <Input
                  label="City"
                  value={form.city}
                  onChangeText={(v) => setField('city', v)}
                  error={errors.city}
                  style={{ flex: 1 }}
                  {...kb.field('city')}
                />
                <Input
                  label="Region / state (optional)"
                  value={form.region}
                  onChangeText={(v) => setField('region', v)}
                  style={{ flex: 1 }}
                  {...kb.field('region')}
                />
              </View>
              <View style={styles.row2}>
                <Input
                  label="Postal code"
                  value={form.postal}
                  onChangeText={(v) => setField('postal', v)}
                  error={errors.postal}
                  style={{ flex: 1 }}
                  {...kb.field('postal')}
                />
                <Input
                  label="Country"
                  value={form.country}
                  onChangeText={(v) => setField('country', v)}
                  error={errors.country}
                  style={{ flex: 1 }}
                  {...kb.field('country')}
                />
              </View>
            </View>

            {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}

            <Button
              label={isReward ? 'Claim my free bracelet' : quote ? `Pay ${amount(quote.total_cents)}` : 'Pay'}
              loading={submitting}
              disabled={!isReward && !quote}
              onPress={onPay}
            />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  h1: { flex: 1, fontFamily: font.display, fontSize: 32, color: colors.ink },
  notice: { fontFamily: font.bold, fontSize: 14, color: colors.terracotta, textAlign: 'center' },
  edge: { borderRadius: 24, backgroundColor: line, paddingBottom: 3 },
  card: { borderRadius: 24, backgroundColor: colors.card, borderWidth: 1.5, borderColor: line, padding: 18, gap: 10 },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  summaryTitle: { fontFamily: font.display, fontSize: 18, color: colors.ink },
  summarySub: { fontFamily: font.semibold, fontSize: 14, color: colors.inkSoft, marginTop: 1 },
  divider: { height: 1.5, backgroundColor: line },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalsLabel: { fontFamily: font.semibold, fontSize: 15, color: colors.inkSoft },
  totalsValue: { fontFamily: font.bold, fontSize: 15, color: colors.ink },
  grandLabel: { fontFamily: font.display, fontSize: 19, color: colors.ink },
  grandValue: { fontFamily: font.display, fontSize: 24, color: colors.ink },
  sectionLabel: { fontFamily: font.display, fontSize: 21, color: colors.ink },
  row2: { flexDirection: 'row', gap: 12 },
  serverError: { fontFamily: font.bold, fontSize: 14, color: colors.terracotta, textAlign: 'center' },
});
