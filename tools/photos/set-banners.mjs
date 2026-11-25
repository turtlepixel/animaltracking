#!/usr/bin/env node
// Set the shop banner art (products.banner_image) for each animal from a folder
// of prepared JPGs named <animal>-banner.jpg (see docs/ASSET_PROMPTS.md,
// Batch D). Dry run by default: lists what it found and what would change.
// Pass --write to upload to the `animal-photos` bucket under banners/ and
// point each product at its banner.
//
//   node set-banners.mjs <folder> [--write]
//
// The file name carries a short content hash, so replacing a banner later
// gets a new URL and phones don't keep showing the cached old one.
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Animal → shop product (ids from seed.sql and seed-products.mjs).
const PRODUCTS = {
  turtle: 'b0000001-0000-4000-8000-000000000001',
  wolf: 'b0000002-0000-4000-8000-000000000002',
  tortoise: 'b0000004-0000-4000-8000-000000000004',
  elephant: 'b0000005-0000-4000-8000-000000000005',
  humpback: 'b0000006-0000-4000-8000-000000000006',
  osprey: 'b0000007-0000-4000-8000-000000000007',
  vulture: 'b0000008-0000-4000-8000-000000000008',
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.resolve(HERE, '../../supabase/.env');
if (!existsSync(envFile)) {
  console.error('Missing supabase/.env (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY); see tools/photos/README.md.');
  process.exit(1);
}
const env = {};
for (const l of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const BUCKET = 'animal-photos';

const dir = process.argv.slice(2).find((a) => !a.startsWith('--'));
const write = process.argv.includes('--write');
if (!dir) {
  console.error('usage: node set-banners.mjs <folder> [--write]');
  process.exit(1);
}

const plan = [];
for (const [animal, productId] of Object.entries(PRODUCTS)) {
  const file = path.join(dir, `${animal}-banner.jpg`);
  if (!existsSync(file)) {
    console.log(`- ${animal}: no ${animal}-banner.jpg, skipped`);
    continue;
  }
  const bytes = readFileSync(file);
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 8);
  const key = `banners/${animal}-${hash}.jpg`;
  const url = db.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
  const { data: product, error } = await db.from('products').select('title, banner_image').eq('id', productId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!product) {
    console.log(`- ${animal}: product ${productId} not found, skipped`);
    continue;
  }
  console.log(`- ${product.title}\n    now:   ${product.banner_image ?? '(none, uses the species photo)'}\n    after: ${url}`);
  plan.push({ productId, key, url, bytes });
}

if (!write) {
  console.log(`\nDry run: ${plan.length} banner(s) ready. Re-run with --write to upload and apply.`);
  process.exit(0);
}

for (const p of plan) {
  const up = await db.storage.from(BUCKET).upload(p.key, p.bytes, { contentType: 'image/jpeg', upsert: true });
  if (up.error) throw new Error(up.error.message);
  const upd = await db.from('products').update({ banner_image: p.url }).eq('id', p.productId);
  if (upd.error) throw new Error(upd.error.message);
}
console.log(`\n✓ ${plan.length} banner(s) uploaded and applied`);
