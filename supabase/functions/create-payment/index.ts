// POST /create-payment  { cart:[{product_id,variant,qty}], email, shipping }
// Auth: caller's JWT (Bearer). Re-prices server-side, creates a pending order,
// and returns a payment URL (mock hosted page in dev, Paysera hosted page in prod).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createPendingOrder, priceCart } from '../_shared/orders.ts';
import { buildPayseraRequest } from '../_shared/paysera.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const PROVIDER = Deno.env.get('PAYMENT_PROVIDER') ?? 'mock';
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

  // Mock provider must be explicitly enabled (see payment-callback). Refuse
  // up front rather than creating an order nobody can pay for.
  if (PROVIDER !== 'paysera' && Deno.env.get('ALLOW_MOCK') !== '1') {
    return json({ error: 'payments are not configured' }, 503);
  }

  try {
    // Identify the buyer from their JWT (anonymous or real).
    const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    const { data: userData } = await supabase.auth.getUser(jwt);
    const userId = userData?.user?.id ?? null;
    if (!userId) return json({ error: 'not authenticated' }, 401);

    const { cart, email, shipping } = await req.json();
    const priced = await priceCart(supabase, cart);
    const order = await createPendingOrder(supabase, {
      userId,
      email: email ?? userData?.user?.email ?? null,
      priced,
      shippingAddress: shipping ?? null,
      provider: PROVIDER,
    });

    const fnBase = `${SUPABASE_URL}/functions/v1`;
    let paymentUrl: string;

    if (PROVIDER === 'paysera') {
      const projectId = Deno.env.get('PAYSERA_PROJECT_ID')!;
      const signPassword = Deno.env.get('PAYSERA_SIGN_PASSWORD')!;
      const test = Deno.env.get('PAYSERA_TEST') === '1' ? 1 : 0;
      paymentUrl = await buildPayseraRequest(
        {
          projectid: projectId,
          orderid: order.id,
          amount: priced.total, // cents
          currency: priced.currency,
          accepturl: `wanderling://order/${order.id}`,
          cancelurl: `wanderling://shop`,
          callbackurl: `${fnBase}/payment-callback?provider=paysera`,
          test,
          p_email: order.email ?? '',
        },
        signPassword,
      );
    } else {
      // Dev mock: a tiny hosted page that simulates the redirect + callback.
      paymentUrl = `${fnBase}/mock-pay?order=${order.id}`;
    }

    return json({ order_id: order.id, payment_url: paymentUrl, total_cents: priced.total, currency: priced.currency });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'error' }, 400);
  }
});
