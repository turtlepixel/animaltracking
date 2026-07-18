import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { createPayment, getProducts } from '@/api';
import { money } from '@/format';
import { colors, font, radius } from '@/theme';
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
  const { productId, variant, qty } = useLocalSearchParams<{ productId: string; variant?: string; qty?: string }>();
  const insets = useSafeAreaInsets();
  const [product, setProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  // Manual keyboard handling: Android edge-to-edge (SDK 54) breaks adjustResize,
  // so KeyboardAvoidingView leaves fields covered. Instead we pad the scroll
  // content by the keyboard height and scroll the focused field into view.
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const kbHeight = useRef(0);
  const focusedInput = useRef<TextInput | null>(null);
  const inputRefs = useRef<Partial<Record<keyof FormState, TextInput | null>>>({});
  const [kbPad, setKbPad] = useState(0);

  const ensureVisible = useCallback(() => {
    const input = focusedInput.current;
    const kb = kbHeight.current;
    if (!input || !kb) return;
    input.measureInWindow((_x, y, _w, h) => {
      const winH = Dimensions.get('window').height;
      const overlap = y + h + 16 - (winH - kb);
      if (overlap > 0) scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
    });
  }, []);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, (e) => {
      kbHeight.current = e.endCoordinates.height;
      setKbPad(e.endCoordinates.height);
      setTimeout(ensureVisible, 60);
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      kbHeight.current = 0;
      setKbPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ensureVisible]);

  const focusProps = (key: keyof FormState) => ({
    ref: (r: TextInput | null) => {
      inputRefs.current[key] = r;
    },
    onFocus: () => {
      focusedInput.current = inputRefs.current[key] ?? null;
      setTimeout(ensureVisible, 60);
    },
  });

  const quantity = Math.max(1, Math.min(5, Number(qty) || 1));
  const chosenVariant = variant && variant.length > 0 ? variant : null;

  useEffect(() => {
    getProducts()
      .then((all) => setProduct(all.find((p) => p.id === productId) ?? null))
      .catch(() => {});
  }, [productId]);

  const subtotal = useMemo(() => (product ? product.price_cents * quantity : 0), [product, quantity]);
  const shippingCents = 500;
  const total = subtotal + shippingCents;
  const currency = product?.currency ?? 'EUR';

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
    if (!product) return;
    if (!validate()) return;
    setServerError('');
    setSubmitting(true);
    try {
      const result = await createPayment(
        [{ product_id: product.id, variant: chosenVariant, qty: quantity }],
        form.email.trim(),
        {
          name: form.name.trim(),
          line1: form.line1.trim(),
          line2: form.line2.trim() || null,
          city: form.city.trim(),
          region: form.region.trim() || null,
          postal: form.postal.trim(),
          country: form.country.trim(),
        },
      );
      router.replace({ pathname: '/pay', params: { url: result.payment_url, orderId: result.order_id } });
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Something went wrong starting checkout.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!product) return <View style={styles.fill} />;

  return (
    <View style={styles.fill}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          padding: 24,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 40 + kbPad,
          gap: 18,
        }}
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.h1}>Checkout</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle}>{product.title}</Text>
              {chosenVariant ? <Text style={styles.summarySub}>{chosenVariant}</Text> : null}
              <Text style={styles.summarySub}>Qty {quantity}</Text>
            </View>
            <Text style={styles.summaryPrice}>{money(subtotal, currency)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Subtotal</Text>
            <Text style={styles.totalsValue}>{money(subtotal, currency)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Shipping</Text>
            <Text style={styles.totalsValue}>{money(shippingCents, currency)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.totalsRow}>
            <Text style={styles.grandLabel}>Total</Text>
            <Text style={styles.grandValue}>{money(total, currency)}</Text>
          </View>
        </View>

        <View style={{ gap: 14 }}>
          <Text style={styles.sectionLabel}>CONTACT</Text>
          <Input
            label="Email"
            value={form.email}
            onChangeText={(v) => setField('email', v)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="you@example.com"
            error={errors.email}
            {...focusProps('email')}
          />
        </View>

        <View style={{ gap: 14 }}>
          <Text style={styles.sectionLabel}>SHIPPING ADDRESS</Text>
          <Input label="Full name" value={form.name} onChangeText={(v) => setField('name', v)} error={errors.name} {...focusProps('name')} />
          <Input label="Address line 1" value={form.line1} onChangeText={(v) => setField('line1', v)} error={errors.line1} {...focusProps('line1')} />
          <Input label="Address line 2 (optional)" value={form.line2} onChangeText={(v) => setField('line2', v)} {...focusProps('line2')} />
          <View style={styles.row2}>
            <Input label="City" value={form.city} onChangeText={(v) => setField('city', v)} error={errors.city} style={{ flex: 1 }} {...focusProps('city')} />
            <Input label="Region / state (optional)" value={form.region} onChangeText={(v) => setField('region', v)} style={{ flex: 1 }} {...focusProps('region')} />
          </View>
          <View style={styles.row2}>
            <Input label="Postal code" value={form.postal} onChangeText={(v) => setField('postal', v)} error={errors.postal} style={{ flex: 1 }} {...focusProps('postal')} />
            <Input label="Country" value={form.country} onChangeText={(v) => setField('country', v)} error={errors.country} style={{ flex: 1 }} {...focusProps('country')} />
          </View>
        </View>

        {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}

        <Button label="Pay" loading={submitting} onPress={onPay} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bold, fontSize: 26, color: colors.ink, marginTop: -4 },
  h1: { fontFamily: font.black, fontSize: 20, color: colors.ink },
  card: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(34,48,30,0.08)',
    padding: 18,
    gap: 10,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  summaryTitle: { fontFamily: font.black, fontSize: 16, color: colors.ink },
  summarySub: { fontFamily: font.bold, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  summaryPrice: { fontFamily: font.black, fontSize: 16, color: colors.ink },
  divider: { height: 1, backgroundColor: 'rgba(34,48,30,0.1)' },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalsLabel: { fontFamily: font.semibold, fontSize: 13.5, color: colors.inkSoft },
  totalsValue: { fontFamily: font.bold, fontSize: 13.5, color: colors.inkSoft },
  grandLabel: { fontFamily: font.black, fontSize: 15, color: colors.ink },
  grandValue: { fontFamily: font.black, fontSize: 17, color: colors.primary },
  sectionLabel: { fontFamily: font.black, fontSize: 11, letterSpacing: 1.5, color: colors.muted },
  row2: { flexDirection: 'row', gap: 12 },
  serverError: { fontFamily: font.bold, fontSize: 13, color: colors.terracotta, textAlign: 'center' },
});
