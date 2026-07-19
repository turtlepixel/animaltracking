#!/usr/bin/env node
// Wanderwild self-fulfillment CLI.
//
//   node fulfill.mjs list [--all]          paid orders (--all includes fulfilled)
//   node fulfill.mjs cards <order-id>      write cards-<id>.html (print-ready QR cards)
//   node fulfill.mjs ship <order-id> [--tracking <num>]   mark fulfilled
//
// Order ids may be abbreviated to a unique prefix.
// Reads supabase/.env (gitignored) for SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(HERE, '../../supabase/.env');
// The QR encodes a URL; the app's extractCode() takes the code from /c/<CODE>,
// so the link keeps working even after the web storefront domain changes.
const CLAIM_BASE = process.env.WANDERWILD_CLAIM_BASE ?? 'https://wanderwild.example/c/';

function loadEnv() {
  if (!existsSync(ENV_PATH)) {
    console.error(
      `Missing ${ENV_PATH}\n\n` +
        'Create it with (Supabase dashboard -> Project Settings -> API keys):\n\n' +
        '  SUPABASE_URL=https://ylieimszldbvcqvggwoy.supabase.co\n' +
        '  SUPABASE_SERVICE_ROLE_KEY=<service_role key>\n\n' +
        'The file is gitignored - never commit it.',
    );
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error(`supabase/.env must define SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY`);
    process.exit(1);
  }
  return env;
}

const env = loadEnv();
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const eur = (cents, cur = 'EUR') =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: cur }).format((cents ?? 0) / 100);

async function resolveOrderId(prefix) {
  const { data, error } = await db.from('orders').select('id').ilike('id', `${prefix}%`);
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error(`no order matching "${prefix}"`);
  if (data.length > 1) throw new Error(`"${prefix}" is ambiguous (${data.length} matches) - use more characters`);
  return data[0].id;
}

async function fetchOrder(id) {
  const { data: order, error } = await db
    .from('orders')
    .select('*, order_items(*, products(title))')
    .eq('id', id)
    .single();
  if (error) throw new Error(error.message);
  const { data: codes, error: codeErr } = await db
    .from('claim_codes')
    .select('id, code, status')
    .eq('order_id', id);
  if (codeErr) throw new Error(codeErr.message);
  return { order, codes: codes ?? [] };
}

function itemSummary(order) {
  return (order.order_items ?? [])
    .map((i) => `${i.products?.title ?? i.product_id}${i.variant ? ` (${i.variant})` : ''} x${i.qty}`)
    .join(', ');
}

function addrOneLine(a) {
  if (!a) return '-';
  return [a.name, a.line1, a.line2, a.city, a.region, a.postal, a.country].filter(Boolean).join(', ');
}

// ---------------------------------------------------------------- commands --

async function cmdList(all) {
  const statuses = all ? ['paid', 'fulfilled'] : ['paid'];
  const { data, error } = await db
    .from('orders')
    .select('*, order_items(*, products(title))')
    .in('status', statuses)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  if (!data?.length) {
    console.log(all ? 'No paid or fulfilled orders.' : 'No paid orders waiting for fulfillment. \u{1F389}');
    return;
  }
  for (const o of data) {
    const { data: codes } = await db.from('claim_codes').select('code, status').eq('order_id', o.id);
    console.log(
      [
        `● ${o.id.slice(0, 8)}  ${o.status.toUpperCase()}  ${new Date(o.created_at).toISOString().slice(0, 10)}  ${eur(o.total_cents, o.currency)}`,
        `  items:    ${itemSummary(o)}`,
        `  ship to:  ${addrOneLine(o.shipping_address)}`,
        `  email:    ${o.email ?? '-'}`,
        `  codes:    ${(codes ?? []).map((c) => `${c.code} [${c.status}]`).join('  ') || '(none allocated)'}`,
        o.tracking_number ? `  tracking: ${o.tracking_number}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    );
    console.log();
  }
  console.log(`${data.length} order(s). Next: node fulfill.mjs cards <order-id>`);
}

async function cmdCards(prefix) {
  const id = await resolveOrderId(prefix);
  const { order, codes } = await fetchOrder(id);
  if (!codes.length) throw new Error(`order ${id.slice(0, 8)} has no allocated claim codes (is it paid?)`);

  const cards = [];
  for (const c of codes) {
    const qr = await QRCode.toDataURL(`${CLAIM_BASE}${c.code}`, {
      width: 640,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#1d2b1f', light: '#faf6ec' },
    });
    cards.push({ code: c.code, status: c.status, qr });
    if (c.status !== 'unclaimed') {
      console.warn(`⚠ code ${c.code} is "${c.status}" - printing anyway, but check before shipping.`);
    }
  }

  const cardHtml = cards
    .map(
      (c) => `
    <div class="card">
      <div class="card-inner">
        <div class="brand">wanderwild</div>
        <div class="headline">A wild animal is<br/>waiting to meet you</div>
        <img class="qr" src="${c.qr}" alt="QR"/>
        <div class="code">${c.code}</div>
        <div class="hint">Scan with the Wanderwild app to reveal<br/>your animal and follow its real journey.</div>
      </div>
    </div>`,
    )
    .join('\n');

  const html = `<!doctype html>
<html><head><meta charset="utf-8"/>
<title>Wanderwild cards — order ${order.id.slice(0, 8)}</title>
<style>
  :root { --ink:#1d2b1f; --cream:#faf6ec; --green:#2e5d43; --sand:#c9a86a; }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: 'Nunito', 'Segoe UI', sans-serif; background:#eee; padding: 20px; }
  .meta { max-width: 640px; margin: 0 auto 16px; font-size: 13px; color: #444;
          background:#fff; border-radius: 10px; padding: 14px 18px; }
  .meta b { color: #111; }
  .sheet { display: flex; flex-wrap: wrap; gap: 8mm; justify-content: center; }
  .card { width: 74mm; height: 105mm; background: var(--cream); color: var(--ink);
          border: 1px dashed #bbb; border-radius: 4mm; overflow: hidden;
          page-break-inside: avoid; }
  .card-inner { height: 100%; display: flex; flex-direction: column; align-items: center;
                justify-content: space-between; padding: 8mm 6mm; text-align: center; }
  .brand { font-weight: 900; letter-spacing: 2.5px; text-transform: lowercase;
           color: var(--green); font-size: 12px; }
  .headline { font-weight: 900; font-size: 17px; line-height: 1.25; }
  .qr { width: 42mm; height: 42mm; border-radius: 2mm; }
  .code { font-weight: 800; letter-spacing: 3px; font-size: 13px; color: var(--green); }
  .hint { font-size: 9.5px; line-height: 1.45; color: #4a5548; }
  @media print {
    body { background: #fff; padding: 0; }
    .meta { display: none; }
    .card { border: 1px dashed #ccc; }
  }
</style></head>
<body>
  <div class="meta">
    <b>Order ${order.id.slice(0, 8)}</b> · ${itemSummary(order)} · ${eur(order.total_cents, order.currency)}<br/>
    Ship to: ${addrOneLine(order.shipping_address)}<br/>
    ${cards.length} card(s). Print at 100% scale (no fit-to-page), cut along the dashed lines,
    pack one card per keepsake. <b>Do not write the animal anywhere.</b>
  </div>
  <div class="sheet">${cardHtml}</div>
</body></html>`;

  const out = path.join(HERE, `cards-${order.id.slice(0, 8)}.html`);
  writeFileSync(out, html);
  console.log(`Wrote ${out} (${cards.length} card(s)). Open it and print at 100% scale.`);
  console.log(`After packing & shipping: node fulfill.mjs ship ${order.id.slice(0, 8)} --tracking <num>`);
}

async function cmdShip(prefix, tracking) {
  const id = await resolveOrderId(prefix);
  const { order } = await fetchOrder(id);
  if (order.status !== 'paid' && order.status !== 'fulfilled') {
    throw new Error(`order ${id.slice(0, 8)} is "${order.status}" - only paid orders can be shipped`);
  }
  const patch = { status: 'fulfilled' };
  if (tracking) patch.tracking_number = tracking;
  const { error } = await db.from('orders').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
  console.log(
    `Order ${id.slice(0, 8)} marked fulfilled${tracking ? ` (tracking ${tracking})` : ''}.` +
      (order.email ? ` Buyer: ${order.email}` : ''),
  );
  // TODO Phase D: send the shipped email (Resend) once a sender domain exists.
}

// ------------------------------------------------------------------- main --

const [cmd, arg, ...rest] = process.argv.slice(2);
const flags = new Map();
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) flags.set(rest[i].slice(2), rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true);
}
const argIsFlag = arg?.startsWith('--');

try {
  if (cmd === 'list') await cmdList(arg === '--all' || flags.has('all'));
  else if (cmd === 'cards' && arg && !argIsFlag) await cmdCards(arg);
  else if (cmd === 'ship' && arg && !argIsFlag) await cmdShip(arg, flags.get('tracking'));
  else {
    console.log('Usage:\n  node fulfill.mjs list [--all]\n  node fulfill.mjs cards <order-id>\n  node fulfill.mjs ship <order-id> [--tracking <num>]');
    process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(`Error: ${e.message}`);
  process.exit(1);
}
