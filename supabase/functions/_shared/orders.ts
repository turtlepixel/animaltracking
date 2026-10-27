// Server-side order pricing, creation, and (on payment) code allocation.
// Prices ALWAYS come from the DB — never trust amounts sent by the client.
import { generateCode } from './codes.ts';
import { variantIsValid } from './lines.ts';
import { shippingCents } from './shipping.ts';

export { FREE_SHIPPING_FROM_CENTS } from './shipping.ts';

export interface CartLine { product_id: string; variant?: string | null; qty: number }

const FLAT_SHIPPING_CENTS = Number(Deno.env.get('SHIPPING_FLAT_CENTS') ?? '500');

/** Re-price a cart from the products table. Throws on unknown/inactive product. */
export async function priceCart(supabase: any, cart: CartLine[]) {
  if (!Array.isArray(cart) || cart.length === 0) throw new Error('empty cart');
  const ids = [...new Set(cart.map((l) => l.product_id))];
  const { data: products, error } = await supabase
    .from('products')
    // `*` so this keeps working whichever migrations have run (reward_only is 0012).
    .select('*')
    .in('id', ids);
  if (error) throw new Error(error.message);
  const byId = new Map((products ?? []).map((p: any) => [p.id, p]));

  let subtotal = 0;
  let conservation = 0;
  let hasPhysical = false;
  const items = cart.map((line) => {
    const p = byId.get(line.product_id);
    // reward_only products (the VIP Bracelet) are earned, never bought.
    if (!p || !p.active || p.reward_only) throw new Error(`invalid product ${line.product_id}`);
    // A colour that was removed (or never existed) can't be fulfilled.
    if (!variantIsValid(p.variants, line.variant)) throw new Error(`invalid colour for product ${line.product_id}`);
    const qty = Math.max(1, Math.floor(line.qty || 1));
    subtotal += p.price_cents * qty;
    conservation += (p.conservation_cents ?? 0) * qty;
    if (p.type !== 'digital') hasPhysical = true;
    return { product: p, variant: line.variant ?? null, qty, unit_price_cents: p.price_cents };
  });

  const currency = (products?.[0]?.currency as string) ?? 'EUR';
  const shipping = shippingCents(hasPhysical, subtotal, FLAT_SHIPPING_CENTS);
  // Tax handled later (VAT/IOSS); kept at 0 for MVP so totals stay explicit.
  const tax = 0;
  return { items, subtotal, shipping, tax, conservation, currency, total: subtotal + shipping + tax };
}

/** Create a pending order + its items. Returns the order row. */
export async function createPendingOrder(
  supabase: any,
  opts: {
    userId: string | null;
    email: string | null;
    priced: Awaited<ReturnType<typeof priceCart>>;
    shippingAddress: unknown;
    provider: string;
  },
) {
  const { priced } = opts;
  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      user_id: opts.userId,
      email: opts.email,
      status: 'pending',
      currency: priced.currency,
      payment_provider: opts.provider,
      subtotal_cents: priced.subtotal,
      shipping_cents: priced.shipping,
      tax_cents: priced.tax,
      total_cents: priced.total,
      conservation_cents: priced.conservation,
      shipping_address: opts.shippingAddress,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  const itemRows = priced.items.map((it) => ({
    order_id: order.id,
    product_id: it.product.id,
    variant: it.variant,
    qty: it.qty,
    unit_price_cents: it.unit_price_cents,
  }));
  const { error: itemErr } = await supabase.from('order_items').insert(itemRows);
  if (itemErr) throw new Error(itemErr.message);
  return order;
}

/**
 * Mark an order paid and allocate one UNCLAIMED claim code per physical unit.
 * Idempotent: safe to call twice (callbacks can fire more than once). Codes stay
 * unclaimed — the reveal happens later when the buyer scans (wait-and-scan).
 */
export async function markPaidAndAllocate(supabase: any, orderId: string) {
  const { data: order, error } = await supabase.from('orders').select('*').eq('id', orderId).single();
  if (error) throw new Error(error.message);
  if (order.status === 'paid' || order.status === 'fulfilled') {
    return { order, alreadyProcessed: true, codes: [] as string[] };
  }

  await supabase.from('orders').update({ status: 'paid' }).eq('id', orderId).neq('status', 'paid');

  const { data: items, error: itemErr } = await supabase
    .from('order_items')
    .select('id, product_id, qty, cert_addon, allocated_code_ids, products:products(type, unlock_species_id, unlock_category)')
    .eq('order_id', orderId);
  if (itemErr) throw new Error(itemErr.message);

  const codes: string[] = [];
  for (const item of items ?? []) {
    if (item.cert_addon) continue; // add-ons don't grant an animal
    if (Array.isArray(item.allocated_code_ids) && item.allocated_code_ids.length) continue; // already allocated
    const product = item.products;
    const rows = Array.from({ length: item.qty }, () => ({
      code: generateCode(),
      status: 'unclaimed',
      unlock_species_id: product?.unlock_species_id ?? null,
      unlock_category: product?.unlock_category ?? null,
      product_id: item.product_id,
      order_id: orderId,
    }));
    const { data: inserted, error: codeErr } = await supabase.from('claim_codes').insert(rows).select('id, code');
    if (codeErr) throw new Error(codeErr.message);
    await supabase
      .from('order_items')
      .update({ allocated_code_ids: (inserted ?? []).map((c: any) => c.id) })
      .eq('id', item.id);
    for (const c of inserted ?? []) codes.push(c.code);
  }
  return { order, alreadyProcessed: false, codes };
}
