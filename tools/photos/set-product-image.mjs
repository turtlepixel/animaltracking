#!/usr/bin/env node
// Set a product's shop photo from a local PNG (a cut-out with transparent
// background, made square). Dry run by default: shows the product and what
// would change. Pass --write to upload to the `animal-photos` bucket under
// products/ and make it the product's first image.
//
//   node set-product-image.mjs <product-id> <image.png> [--write]
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = {};
for (const l of readFileSync(path.resolve(HERE, '../../supabase/.env'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const BUCKET = 'animal-photos';

const [productId, file] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const write = process.argv.includes('--write');
if (!productId || !file || !file.endsWith('.png')) {
  console.error('usage: node set-product-image.mjs <product-id> <image.png> [--write]');
  process.exit(1);
}

const { data: product, error } = await db.from('products').select('id, title, images').eq('id', productId).maybeSingle();
if (error) throw new Error(error.message);
if (!product) throw new Error(`no product ${productId}`);

const key = `products/${path.basename(file)}`;
const url = db.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
// The new photo leads; any other self-hosted photos stay after it.
const images = [url, ...(product.images ?? []).filter((u) => u !== url && u.includes('/storage/v1/'))];

console.log(`${product.title}\n  now:   ${JSON.stringify(product.images)}\n  after: ${JSON.stringify(images)}`);
if (!write) {
  console.log('\nDry run. Re-run with --write to upload and apply.');
  process.exit(0);
}

const up = await db.storage.from(BUCKET).upload(key, readFileSync(file), { contentType: 'image/png', upsert: true });
if (up.error) throw new Error(up.error.message);
const upd = await db.from('products').update({ images }).eq('id', productId);
if (upd.error) throw new Error(upd.error.message);
console.log('\n✓ uploaded and applied');
