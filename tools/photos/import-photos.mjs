#!/usr/bin/env node
// Self-host the animal photos: upload tools/photos/assets/*.jpg to a public
// Supabase Storage bucket, then repoint species.hero_image + animals.hero_image/
// card_art at those stable URLs. No more hotlinking third-party image hosts.
//
//   node import-photos.mjs
//
// Needs supabase/.env with SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
// (Dashboard -> Project Settings -> API). The file is gitignored.

import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(HERE, '../../supabase/.env');
const BUCKET = 'animal-photos';

// species slug -> local file + the species id(s) that use this photo.
const PHOTOS = [
  { slug: 'tortoise',   species: ['33333333-3333-4333-8333-333333333331'] },
  { slug: 'elephant',   species: ['33333333-3333-4333-8333-333333333332'] },
  { slug: 'humpback',   species: ['33333333-3333-4333-8333-333333333333'] },
  { slug: 'osprey',     species: ['33333333-3333-4333-8333-333333333334'] },
  { slug: 'vulture',    species: ['33333333-3333-4333-8333-333333333335'] },
  { slug: 'loggerhead', species: ['11111111-1111-4111-8111-111111111111'] },
  { slug: 'wolf',       species: ['22222222-2222-4222-8222-222222222222'] },
];

function loadEnv() {
  if (!existsSync(ENV_PATH)) {
    console.error(
      `Missing ${ENV_PATH}\n\n` +
        'Create it (Dashboard -> Project Settings -> API):\n' +
        '  SUPABASE_URL=https://ylieimszldbvcqvggwoy.supabase.co\n' +
        '  SUPABASE_SERVICE_ROLE_KEY=<service_role key>\n\n' +
        'Gitignored — never commit it.',
    );
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('supabase/.env must define SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  return env;
}

const env = loadEnv();
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function ensureBucket() {
  const { data } = await db.storage.getBucket(BUCKET);
  if (data) {
    console.log(`bucket "${BUCKET}" exists`);
    return;
  }
  const { error } = await db.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  });
  if (error) throw new Error(`createBucket: ${error.message}`);
  console.log(`created public bucket "${BUCKET}"`);
}

async function run() {
  await ensureBucket();

  for (const p of PHOTOS) {
    const file = path.join(HERE, 'assets', `${p.slug}.jpg`);
    if (!existsSync(file)) {
      console.warn(`⚠ skip ${p.slug}: ${file} missing`);
      continue;
    }
    const bytes = readFileSync(file);
    const key = `${p.slug}.jpg`;

    const { error: upErr } = await db.storage
      .from(BUCKET)
      .upload(key, bytes, { contentType: 'image/jpeg', upsert: true });
    if (upErr) throw new Error(`upload ${key}: ${upErr.message}`);

    const { data: pub } = db.storage.from(BUCKET).getPublicUrl(key);
    const url = pub.publicUrl;

    for (const speciesId of p.species) {
      const { error: sErr } = await db.from('species').update({ hero_image: url }).eq('id', speciesId);
      if (sErr) throw new Error(`update species ${speciesId}: ${sErr.message}`);
      const { error: aErr } = await db
        .from('animals')
        .update({ hero_image: url, card_art: url })
        .eq('species_id', speciesId);
      if (aErr) throw new Error(`update animals for ${speciesId}: ${aErr.message}`);
    }
    console.log(`✓ ${p.slug}  ->  ${url}`);
  }

  console.log('\nDone. Every species + its animals now point at self-hosted photos. Reload the app.');
}

run().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exit(1);
});
