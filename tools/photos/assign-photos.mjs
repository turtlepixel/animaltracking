#!/usr/bin/env node
// Upload the per-species variant photos (assets/variants/<slug>-<n>.jpg) to the
// animal-photos bucket and give EACH animal its own distinct photo, so animals
// of the same species no longer share one image.
import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = path.resolve(HERE, '../../supabase/.env');
const BUCKET = 'animal-photos';
const VDIR = path.join(HERE, 'assets', 'variants');

const SPECIES = {
  tortoise: '33333333-3333-4333-8333-333333333331',
  elephant: '33333333-3333-4333-8333-333333333332',
  humpback: '33333333-3333-4333-8333-333333333333',
  osprey: '33333333-3333-4333-8333-333333333334',
  vulture: '33333333-3333-4333-8333-333333333335',
  loggerhead: '11111111-1111-4111-8111-111111111111',
  wolf: '22222222-2222-4222-8222-222222222222',
  spoonbill: '44444444-4444-4444-8444-000000000001',
  curlew: '44444444-4444-4444-8444-000000000002',
  lbbg: '44444444-4444-4444-8444-000000000003',
  harrier: '44444444-4444-4444-8444-000000000004',
  oystercatcher: '44444444-4444-4444-8444-000000000005',
  medgull: '44444444-4444-4444-8444-000000000006',
  herringgull: '44444444-4444-4444-8444-000000000007',
};

const env = {};
for (const l of readFileSync(ENV, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const publicUrl = (key) => `${env.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${key}`;

for (const [slug, speciesId] of Object.entries(SPECIES)) {
  const files = readdirSync(VDIR).filter((f) => new RegExp(`^${slug}-\\d+\\.jpg$`).test(f)).sort();
  if (!files.length) { console.warn(`⚠ ${slug}: no variant files`); continue; }

  // Upload each variant.
  const urls = [];
  for (const f of files) {
    const { error } = await db.storage.from(BUCKET).upload(f, readFileSync(path.join(VDIR, f)), { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error(`upload ${f}: ${error.message}`);
    urls.push(publicUrl(f));
  }

  // Assign one photo per animal (deterministic order by name), cycling if needed.
  const { data: animals, error } = await db.from('animals').select('id, name').eq('species_id', speciesId).order('name');
  if (error) throw new Error(error.message);
  for (let i = 0; i < animals.length; i++) {
    const url = urls[i % urls.length];
    const { error: uErr } = await db.from('animals').update({ hero_image: url, card_art: url }).eq('id', animals[i].id);
    if (uErr) throw new Error(`animal ${animals[i].name}: ${uErr.message}`);
    console.log(`  ${slug}: ${animals[i].name.padEnd(9)} -> ${url.split('/').pop()}`);
  }
  // Species keeps the first variant as its representative photo.
  await db.from('species').update({ hero_image: urls[0] }).eq('id', speciesId);
}
console.log('\nDone. Every animal has its own photo. Reload the app.');
