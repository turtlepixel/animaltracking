#!/usr/bin/env node
// Set the encyclopedia topic paintings (topics.hero_image) from a folder of
// prepared JPGs named <topic-id>.jpg (see docs/ASSET_PROMPTS.md, Batch F).
// Needs migration 0017 and the topics loaded (tools/content/write-encyclopedia.mjs).
// Dry run by default; --write uploads to the `animal-photos` bucket under
// topics/ and points each topic at its painting.
//
//   node set-topic-art.mjs <folder> [--write]
//
// Topics without a painting keep their coloured icon tile in the app.
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The topics that need a painting; the four habitat topics use the habitat scenes.
const TOPICS = ['why-animals-migrate', 'how-satellite-tags-work', 'what-endangered-means', 'plastic-in-the-sea', 'losing-a-home', 'how-people-protect-animals'];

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
  console.error('usage: node set-topic-art.mjs <folder> [--write]');
  process.exit(1);
}

const plan = [];
const missing = [];
for (const id of TOPICS) {
  const file = path.join(dir, `${id}.jpg`);
  if (!existsSync(file)) {
    missing.push(id);
    continue;
  }
  const { data: topic, error } = await db.from('topics').select('id, title, hero_image').eq('id', id).maybeSingle();
  if (error) {
    console.error(/topics/.test(error.message) ? 'The topics table is missing: apply supabase/migrations/0017_encyclopedia.sql first.' : error.message);
    process.exit(1);
  }
  if (!topic) {
    console.log(`- ${id}: not in the database yet (run tools/content/write-encyclopedia.mjs --write first), skipped`);
    continue;
  }
  const bytes = readFileSync(file);
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 8);
  const key = `topics/${id}-${hash}.jpg`;
  const url = db.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
  console.log(`- ${topic.title}\n    now:   ${topic.hero_image ?? '(icon tile)'}\n    after: ${url}`);
  plan.push({ id, key, url, bytes });
}
if (missing.length) console.log(`\nNo painting yet for: ${missing.join(', ')} (they keep their icon tile).`);

if (!write) {
  console.log(`\nDry run: ${plan.length} painting(s) ready. Re-run with --write to upload and apply.`);
  process.exit(0);
}
for (const p of plan) {
  const up = await db.storage.from(BUCKET).upload(p.key, p.bytes, { contentType: 'image/jpeg', upsert: true });
  if (up.error) throw new Error(up.error.message);
  const upd = await db.from('topics').update({ hero_image: p.url }).eq('id', p.id);
  if (upd.error) throw new Error(upd.error.message);
}
console.log(`\n✓ ${plan.length} painting(s) uploaded and applied`);
