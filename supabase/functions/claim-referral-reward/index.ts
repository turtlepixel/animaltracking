// POST /claim-referral-reward  { email, shipping }
// Auth: caller's JWT (Bearer). Once five invited friends have each claimed an
// animal from a purchased keepsake, the caller can claim one free VIP Bracelet.
// It becomes a EUR 0 order on the normal path (pending -> paid -> claim code
// allocated), so fulfilment ships it like any other order.
//
// Idempotent: the referral_rewards row (primary key user_id) is inserted
// FIRST as the lock. A second call finds it and gets 409; if order creation
// fails, the lock is released so the user can retry.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createPendingOrder, markPaidAndAllocate } from '../_shared/orders.ts';

const REFERRAL_GOAL = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: userData } = await supabase.auth.getUser(jwt);
  const userId = userData?.user?.id ?? null;
  if (!userId) return json({ error: 'not authenticated' }, 401);

  let email: string;
  let shipping: Record<string, string | null>;
  try {
    const body = await req.json();
    email = str(body?.email) || str(userData?.user?.email);
    const s = body?.shipping ?? {};
    shipping = {
      name: str(s.name),
      line1: str(s.line1),
      line2: str(s.line2) || null,
      city: str(s.city),
      region: str(s.region) || null,
      postal: str(s.postal),
      country: str(s.country),
    };
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }
  if (!EMAIL_RE.test(email)) return json({ error: 'a valid email is required' }, 400);
  if (!shipping.name || !shipping.line1 || !shipping.city || !shipping.postal || !shipping.country) {
    return json({ error: 'a complete shipping address is required' }, 400);
  }

  // Eligibility is counted server-side only.
  const { data: qualified, error: qErr } = await supabase.rpc('qualified_referrals', { p_uid: userId });
  if (qErr) return json({ error: qErr.message }, 500);
  if (Number(qualified) < REFERRAL_GOAL) return json({ error: `invite ${REFERRAL_GOAL} friends first` }, 403);

  const { data: product, error: pErr } = await supabase
    .from('products')
    .select('*')
    .eq('reward_only', true)
    .eq('active', true)
    .order('created_at')
    .limit(1)
    .maybeSingle();
  if (pErr) return json({ error: pErr.message }, 500);
  if (!product) return json({ error: 'the reward is not available right now' }, 503);

  // The lock: at most one reward row per user.
  const { data: lock, error: lockErr } = await supabase
    .from('referral_rewards')
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
    .select('user_id');
  if (lockErr) return json({ error: lockErr.message }, 500);
  if (!lock || lock.length === 0) return json({ error: 'reward already claimed' }, 409);

  try {
    const priced = {
      items: [{ product, variant: null, qty: 1, unit_price_cents: 0 }],
      subtotal: 0,
      shipping: 0,
      tax: 0,
      conservation: 0,
      currency: (product.currency as string) ?? 'EUR',
      total: 0,
    };
    const order = await createPendingOrder(supabase, {
      userId,
      email,
      priced,
      shippingAddress: shipping,
      provider: 'reward',
    });
    await markPaidAndAllocate(supabase, order.id);
    await supabase.from('referral_rewards').update({ order_id: order.id }).eq('user_id', userId);
    return json({ order_id: order.id });
  } catch (e) {
    // Release the lock so the user can try again.
    await supabase.from('referral_rewards').delete().eq('user_id', userId).is('order_id', null);
    return json({ error: e instanceof Error ? e.message : 'error' }, 500);
  }
});
