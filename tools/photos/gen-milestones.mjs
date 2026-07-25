#!/usr/bin/env node
// Derive journey milestones from each animal's REAL track: the tagging day, the
// biggest travel bursts, the halfway mark, and the last fix. Facts come from the
// data (distance, dates, coordinates) — no invented events.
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

const DAY = 86400000;
const FORCE = process.argv.includes('--force');

function hemi(lat, lng) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${ns} ${Math.abs(lng).toFixed(1)}°${ew}`;
}

const { data: animals, error } = await db.from('animals').select('id, name, tagged_place, species_id, species:species(common_name, category)');
if (error) throw new Error(error.message);

for (const a of animals) {
  const { count } = await db.from('journey_milestones').select('id', { count: 'exact', head: true }).eq('animal_id', a.id);
  if (count > 0 && !FORCE) { console.log(`· ${a.name}: already has ${count} — skipping`); continue; }

  // Pull the track via the same RPC the app uses, so positions match the map.
  const { data: journey, error: jErr } = await db.rpc('get_journey', { p_animal_id: a.id, p_max_points: 500 });
  if (jErr) { console.warn(`⚠ ${a.name}: ${jErr.message}`); continue; }
  const pts = journey?.points ?? [];
  if (pts.length < 4) { console.log(`· ${a.name}: too few points`); continue; }

  const start = pts[0];
  const end = pts[pts.length - 1];
  const totalKm = end.km;
  const dayOf = (p) => Math.max(0, Math.round((p.t - start.t) / DAY));
  const cat = a.species?.category;
  const moveWord = cat === 'sea' ? 'swimming' : cat === 'air' ? 'flying' : 'travelling';

  const rows = [
    {
      animal_id: a.id,
      day_number: 0,
      ts: new Date(start.t).toISOString(),
      title: a.tagged_place ? `Tagged at ${a.tagged_place}` : 'Tagged and released',
      description: `Fitted with a tracker and released. The journey begins here.`,
      place_label: a.tagged_place ?? hemi(start.lat, start.lng),
      cumulative_km: 0,
    },
  ];

  // Biggest single-leg burst: the most ground covered between two fixes.
  let bigIdx = 0;
  let bigJump = 0;
  for (let i = 1; i < pts.length; i++) {
    const leg = pts[i].km - pts[i - 1].km;
    if (leg > bigJump) { bigJump = leg; bigIdx = i; }
  }
  if (bigJump > 5 && bigIdx > 0 && bigIdx < pts.length - 1) {
    const p = pts[bigIdx];
    rows.push({
      animal_id: a.id,
      day_number: dayOf(p),
      ts: new Date(p.t).toISOString(),
      title: `Fastest stretch — ${Math.round(bigJump).toLocaleString()} km`,
      description: `The longest distance recorded between two fixes: ${Math.round(bigJump).toLocaleString()} km of ${moveWord} in one leg.`,
      place_label: hemi(p.lat, p.lng),
      cumulative_km: Math.round(p.km),
    });
  }

  // Halfway by distance.
  const half = pts.find((p) => p.km >= totalKm / 2);
  if (half && totalKm > 20) {
    rows.push({
      animal_id: a.id,
      day_number: dayOf(half),
      ts: new Date(half.t).toISOString(),
      title: 'Halfway point',
      description: `Half the total distance covered — ${Math.round(half.km).toLocaleString()} km down.`,
      place_label: hemi(half.lat, half.lng),
      cumulative_km: Math.round(half.km),
    });
  }

  // Furthest point from the tagging site (the turnaround of a migration).
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const distFromStart = (p) => {
    const dLat = rad(p.lat - start.lat), dLon = rad(p.lng - start.lng);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(start.lat)) * Math.cos(rad(p.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  let farP = pts[0], farD = 0;
  for (const p of pts) { const d = distFromStart(p); if (d > farD) { farD = d; farP = p; } }
  if (farD > 50 && farP !== end && farP !== start) {
    rows.push({
      animal_id: a.id,
      day_number: dayOf(farP),
      ts: new Date(farP.t).toISOString(),
      title: `Furthest from home — ${Math.round(farD).toLocaleString()} km away`,
      description: `The most distant point from where ${a.name} was tagged.`,
      place_label: hemi(farP.lat, farP.lng),
      cumulative_km: Math.round(farP.km),
    });
  }

  rows.push({
    animal_id: a.id,
    day_number: dayOf(end),
    ts: new Date(end.t).toISOString(),
    title: 'Last recorded position',
    description: `${Math.round(totalKm).toLocaleString()} km logged over ${dayOf(end)} days of tracking.`,
    place_label: hemi(end.lat, end.lng),
    cumulative_km: Math.round(totalKm),
  });

  // De-dupe by day so pins don't stack.
  const seen = new Set();
  const unique = rows.filter((r) => (seen.has(r.day_number) ? false : seen.add(r.day_number)));
  unique.sort((x, y) => x.day_number - y.day_number);

  if (FORCE) await db.from('journey_milestones').delete().eq('animal_id', a.id);
  const { error: insErr } = await db.from('journey_milestones').insert(unique);
  if (insErr) { console.warn(`⚠ ${a.name}: ${insErr.message}`); continue; }
  console.log(`✓ ${a.name.padEnd(9)} ${unique.length} milestones (${Math.round(totalKm).toLocaleString()} km)`);
}
console.log('\nDone.');
