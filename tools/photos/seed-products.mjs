#!/usr/bin/env node
// Add a Journey Bracelet product for each of the 5 species that has none, so the
// whole roster is buyable in the shop (not just turtle + wolf). Idempotent.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = path.resolve(HERE, '../../supabase/.env');
const env = {};
for (const l of readFileSync(ENV, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const img = (slug) => `${env.SUPABASE_URL}/storage/v1/object/public/animal-photos/${slug}-1.jpg`;

const PRODUCTS = [
  { id: 'b0000004-0000-4000-8000-000000000004', title: 'Galápagos Tortoise Journey Bracelet', species: '33333333-3333-4333-8333-333333333331', slug: 'tortoise', variants: ['Lava', 'Moss', 'Sand', 'Cactus', 'Shell', 'Ash'], desc: 'Woven cord bracelet. Unlocks one surprise tracked Galápagos giant tortoise.' },
  { id: 'b0000005-0000-4000-8000-000000000005', title: 'African Elephant Journey Bracelet', species: '33333333-3333-4333-8333-333333333332', slug: 'elephant', variants: ['Savanna', 'Dusk', 'Clay', 'Acacia', 'Slate', 'Baobab'], desc: 'Woven cord bracelet. Unlocks one surprise tracked African elephant.' },
  { id: 'b0000006-0000-4000-8000-000000000006', title: 'Humpback Whale Journey Bracelet', species: '33333333-3333-4333-8333-333333333333', slug: 'humpback', variants: ['Deep', 'Wave', 'Kelp', 'Coral', 'Foam', 'Tide'], desc: 'Woven cord with a recycled-ocean-plastic clasp. Unlocks one surprise tracked humpback whale.' },
  { id: 'b0000007-0000-4000-8000-000000000007', title: 'Osprey Journey Bracelet', species: '33333333-3333-4333-8333-333333333334', slug: 'osprey', variants: ['Sky', 'Talon', 'River', 'Pine', 'Cloud', 'Dune'], desc: 'Woven cord bracelet. Unlocks one surprise tracked osprey.' },
  { id: 'b0000008-0000-4000-8000-000000000008', title: 'Turkey Vulture Journey Bracelet', species: '33333333-3333-4333-8333-333333333335', slug: 'vulture', variants: ['Thermal', 'Canyon', 'Dusk', 'Mesa', 'Ember', 'Bone'], desc: 'Woven cord bracelet. Unlocks one surprise tracked turkey vulture.' },
];

for (const p of PRODUCTS) {
  const row = {
    id: p.id,
    type: 'bracelet',
    title: p.title,
    unlock_species_id: p.species,
    unlock_category: null,
    price_cents: 2900,
    currency: 'EUR',
    variants: p.variants,
    description: p.desc,
    images: [img(p.slug)],
    conservation_cents: 500,
    active: true,
  };
  const { error } = await db.from('products').upsert(row, { onConflict: 'id' });
  if (error) throw new Error(`${p.title}: ${error.message}`);
  console.log(`✓ ${p.title}`);
}
console.log('\nDone. 5 new bracelets added — the shop now covers every species.');
