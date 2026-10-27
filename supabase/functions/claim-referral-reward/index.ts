// POST /claim-referral-reward  { email, shipping }
// Auth: caller's JWT (Bearer). Once five invited friends have each claimed an
// animal from a purchased keepsake, the caller can claim one free VIP Bracelet.
// It becomes a EUR 0 paid order with its claim code already allocated, so
// fulfilment ships it like any other order.
//
// All-or-nothing: eligibility, the one-per-user lock, the order, its item and
// the claim code are written by a single SQL function (claim_referral_reward,
// migration 0014), so a failure can't leave a half-claimed reward and a retry
// can't pay out twice.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { generateCode } from '../_shared/codes.ts';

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

  const { data: orderId, error } = await supabase.rpc('claim_referral_reward', {
    p_uid: userId,
    p_email: email,
    p_shipping: shipping,
    p_code: generateCode(),
  });

  if (error) {
    const msg = error.message ?? '';
    // A concurrent second claim trips the referral_rewards primary key.
    if (msg.includes('reward already claimed') || (error.code === '23505' && msg.includes('referral_rewards'))) {
      return json({ error: 'reward already claimed' }, 409);
    }
    if (msg.includes('not eligible yet')) return json({ error: 'invite 5 friends first' }, 403);
    if (msg.includes('reward unavailable')) return json({ error: 'the reward is not available right now' }, 503);
    return json({ error: msg || 'error' }, 500);
  }
  return json({ order_id: orderId });
});
