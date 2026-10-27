// POST /quote-cart  { cart:[{product_id,variant,qty}] }
// Read-only price quote for the cart screen and checkout summary. Prices come
// from the DB via priceCart (the same code create-payment charges with), so
// what the user sees is what they'll pay. Unknown or inactive products are
// reported back instead of failing the whole quote. Writes nothing.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { variantIsValid } from '../_shared/lines.ts';
import { FREE_SHIPPING_FROM_CENTS, priceCart, type CartLine } from '../_shared/orders.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  // Least privilege: the anon client only sees active products (RLS), which is
  // exactly the set that may be quoted.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);

  let cart: CartLine[];
  try {
    const body = await req.json();
    if (!Array.isArray(body?.cart)) return json({ error: 'cart must be an array' }, 400);
    cart = body.cart
      .filter((l: any) => l && typeof l.product_id === 'string')
      .map((l: any) => ({
        product_id: l.product_id,
        variant: typeof l.variant === 'string' ? l.variant : null,
        qty: Number(l.qty) || 1,
      }));
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }

  try {
    const ids = [...new Set(cart.map((l) => l.product_id))];
    const wellFormed = ids.filter((id) => UUID_RE.test(id));
    const { data: found, error } = wellFormed.length
      ? await supabase.from('products').select('*').eq('active', true).in('id', wellFormed)
      : { data: [], error: null };
    if (error) throw new Error(error.message);

    // Same rule as priceCart: reward-only products are never for sale.
    const byId = new Map((found ?? []).filter((p: { reward_only?: boolean }) => !p.reward_only).map((p: any) => [p.id, p]));
    const invalid = ids.filter((id) => !byId.has(id));
    // Lines whose product is fine but whose colour is no longer offered.
    const invalidLines = cart
      .filter((l) => byId.has(l.product_id) && !variantIsValid(byId.get(l.product_id).variants, l.variant))
      .map((l) => ({ product_id: l.product_id, variant: l.variant ?? null }));
    const lines = cart.filter((l) => byId.has(l.product_id) && variantIsValid(byId.get(l.product_id).variants, l.variant));

    if (lines.length === 0) {
      return json({
        subtotal_cents: 0,
        shipping_cents: 0,
        total_cents: 0,
        currency: 'EUR',
        free_shipping_from_cents: FREE_SHIPPING_FROM_CENTS,
        invalid_product_ids: invalid,
        invalid_lines: invalidLines,
      });
    }

    const priced = await priceCart(supabase, lines);
    return json({
      subtotal_cents: priced.subtotal,
      shipping_cents: priced.shipping,
      total_cents: priced.total,
      currency: priced.currency,
      free_shipping_from_cents: FREE_SHIPPING_FROM_CENTS,
      invalid_product_ids: invalid,
      invalid_lines: invalidLines,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'error' }, 400);
  }
});
