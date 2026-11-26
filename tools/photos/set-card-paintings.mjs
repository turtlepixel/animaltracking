#!/usr/bin/env node
// Set the painted card art (species.card_painting) from a folder of prepared
// JPGs named <slug>-card.jpg (see docs/ASSET_PROMPTS.md, Batch E). Needs
// migration 0016. Dry run by default; --write uploads to the `animal-photos`
// bucket under cards/ and points each species at its painting.
//
//   node set-card-paintings.mjs <folder> [--write]
//
// Species that already have a painted shop banner use it as card art, so this
// is only needed for the ones that don't (or to replace a banner on the card).
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// File slug → species common name, as stored in the species table.
const SPECIES = {
  curlew: 'Eurasian curlew',
  oystercatcher: 'Eurasian oystercatcher',
  spoonbill: 'Eurasian spoonbill',
  'herring-gull': 'European herring gull',
  'lesser-black-backed-gull': 'Lesser black-backed gull',
  'mediterranean-gull': 'Mediterranean gull',
  'marsh-harrier': 'Western marsh harrier',
  turtle: 'Loggerhead sea turtle',
  humpback: 'Humpback whale',
  wolf: 'Gray wolf',
  elephant: 'African elephant',
  tortoise: 'Galápagos giant tortoise',
  osprey: 'Osprey',
  vulture: 'Turkey vulture',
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
  console.error('usage: node set-card-paintings.mjs <folder> [--write]');
  process.exit(1);
}

const plan = [];
for (const [slug, name] of Object.entries(SPECIES)) {
  const file = path.join(dir, `${slug}-card.jpg`);
  if (!existsSync(file)) continue;
  const { data: species, error } = await db.from('species').select('id, common_name, card_painting').eq('common_name', name).maybeSingle();
  if (error) {
    if (/card_painting/.test(error.message)) {
      console.error('species.card_painting is missing: apply supabase/migrations/0016_card_paintings.sql first.');
      process.exit(1);
    }
    throw new Error(error.message);
  }
  if (!species) {
    console.log(`- ${slug}: no species named "${name}", skipped`);
    continue;
  }
  const bytes = readFileSync(file);
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 8);
  const key = `cards/${slug}-${hash}.jpg`;
  const url = db.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
  console.log(`- ${species.common_name}\n    now:   ${species.card_painting ?? '(none)'}\n    after: ${url}`);
  plan.push({ id: species.id, key, url, bytes });
}

if (!write) {
  console.log(`\nDry run: ${plan.length} painting(s) ready. Re-run with --write to upload and apply.`);
  process.exit(0);
}
for (const p of plan) {
  const up = await db.storage.from(BUCKET).upload(p.key, p.bytes, { contentType: 'image/jpeg', upsert: true });
  if (up.error) throw new Error(up.error.message);
  const upd = await db.from('species').update({ card_painting: p.url }).eq('id', p.id);
  if (upd.error) throw new Error(upd.error.message);
}
console.log(`\n✓ ${plan.length} painting(s) uploaded and applied`);
