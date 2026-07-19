#!/usr/bin/env node
// Movebank Data Repository -> Wanderwild SQL ingest.
//
//   node ingest-movebank.mjs <doi> [options]
//
// Resolves a Data Repository DOI through the DSpace REST API, verifies the
// license (CC0 / CC-BY only -- CC-BY-NC is rejected, per PROJECT_SPEC §3),
// downloads the movement CSV, picks the best-tracked individual(s), thins the
// track to a sane point count, and emits a .sql file that inserts a
// data_sources row, one animals row per individual, and their journey_points.
//
// It DOES NOT invent data: coordinates come straight from the CSV. Species
// editorial content (facts/threats/IUCN) is authored separately -- this tool
// only references an existing species id (--species <uuid>).
//
// Options:
//   --species <uuid>     species.id to attach animals to (required)
//   --source-id <uuid>   fixed data_sources.id (default: derived from DOI)
//   --name <label>       individual-local-identifier to ingest (repeatable);
//                        default: the single individual with the most fixes
//   --rename <from=To>   pretty display name for an individual (repeatable)
//   --rarity <tier>      common|rare|legendary applied to all (default common)
//   --weight <n>         assign_weight (default: 100/20/2 by rarity)
//   --max-points <n>     thin each track to <= n points (default 400)
//   --category <cat>     sea|land|air, for a helpful comment only
//   --out <file>         output path (default: ./out/<slug>.sql)
//   --cache <dir>        CSV cache dir (default: ./.cache)
//   --list-individuals   just print individuals + fix counts and exit
//   --dry-run            parse + summarize, do not write SQL

import { mkdirSync, existsSync, writeFileSync, readFileSync, createWriteStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const API = 'https://datarepository.movebank.org/server/api';

// ----------------------------------------------------------------- args ----

function parseArgs(argv) {
  const o = { renames: {}, names: [], maxPoints: 400, rarity: 'common', cache: path.join(HERE, '.cache') };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--species') o.species = next();
    else if (a === '--source-id') o.sourceId = next();
    else if (a === '--name') o.names.push(next());
    else if (a === '--rename') { const [f, t] = next().split('='); o.renames[f] = t; }
    else if (a === '--rarity') o.rarity = next();
    else if (a === '--weight') o.weight = Number(next());
    else if (a === '--max-points') o.maxPoints = Number(next());
    else if (a === '--category') o.category = next();
    else if (a === '--out') o.out = next();
    else if (a === '--cache') o.cache = next();
    else if (a === '--list-individuals') o.listOnly = true;
    else if (a === '--auto') o.auto = Number(next());
    else if (a === '--max-gap') o.maxGap = Number(next());
    else if (a === '--exclude') o.exclude = (o.exclude || []).concat(next());
    else if (a === '--dry-run') o.dryRun = true;
    else if (!a.startsWith('--')) rest.push(a);
    else throw new Error(`unknown option ${a}`);
  }
  o.doi = rest[0];
  return o;
}

// -------------------------------------------------------------- helpers ----

const DEFAULT_WEIGHT = { common: 100, rare: 20, legendary: 2 };
const uuidFromString = (s) => {
  const h = createHash('sha1').update(s).digest('hex');
  // Format 32 hex chars into a v5-shaped uuid (deterministic, stable per DOI).
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48);
const sqlStr = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

async function getJSON(url) {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url}`);
  return r.json();
}

function meta(item, key) {
  const m = item.metadata?.[key];
  return m && m[0] ? m[0].value : null;
}

// A minimal CSV parser that handles quoted fields with embedded commas.
function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

// -------------------------------------------------------------- pipeline ----

async function resolveDoi(doi) {
  const id = doi.startsWith('doi:') ? doi : `doi:${doi}`;
  const item = await getJSON(`${API}/pid/find?id=${encodeURIComponent(id)}`);
  if (item.type !== 'item') throw new Error(`DOI did not resolve to an item (got ${item.type})`);
  return item;
}

function licenseCode(rights) {
  const r = (rights || '').toLowerCase();
  if (r.includes('cc0') || r.includes('public domain') || r.includes('zero')) return 'cc0';
  if (r.includes('by-nc') || r.includes('noncommercial') || r.includes('non-commercial')) return 'REJECT';
  if (r.includes('cc-by') || r.includes('cc by') || r.includes('attribution')) return 'cc-by';
  return 'UNKNOWN';
}

async function findMovementCsv(itemUuid) {
  const bundles = await getJSON(`${API}/core/items/${itemUuid}/bundles`);
  const original = (bundles._embedded?.bundles || []).find((b) => b.name === 'ORIGINAL');
  if (!original) throw new Error('no ORIGINAL bundle');
  const bits = await getJSON(`${API}/core/bundles/${original.uuid}/bitstreams`);
  const csvs = (bits._embedded?.bitstreams || []).filter((b) => /\.csv$/i.test(b.name) && !/reference-data/i.test(b.name));
  if (!csvs.length) throw new Error('no movement CSV bitstream found');
  // The movement file is the large one; reference-data is already excluded.
  csvs.sort((a, b) => b.sizeBytes - a.sizeBytes);
  return csvs[0];
}

async function downloadCsv(bitstream, cacheDir) {
  mkdirSync(cacheDir, { recursive: true });
  const cachePath = path.join(cacheDir, `${bitstream.uuid}.csv`);
  if (existsSync(cachePath)) return readFileSync(cachePath, 'utf8');
  const url = `${API}/core/bitstreams/${bitstream.uuid}/content`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download failed ${r.status} for ${url}`);
  const text = await r.text();
  writeFileSync(cachePath, text);
  return text;
}

function parseTrack(csv) {
  const lines = csv.split(/\r?\n/);
  const header = parseCsvLine(lines[0]);
  const col = (name) => header.indexOf(name);
  const iTs = col('timestamp');
  const iLon = col('location-long');
  const iLat = col('location-lat');
  const iInd = col('individual-local-identifier');
  if (iTs < 0 || iLon < 0 || iLat < 0) {
    throw new Error(`CSV missing expected Movebank columns (timestamp/location-long/location-lat). Header: ${header.slice(0, 8).join(', ')}...`);
  }
  const byInd = new Map();
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const f = parseCsvLine(lines[i]);
    const lon = parseFloat(f[iLon]);
    const lat = parseFloat(f[iLat]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue; // skip empty fixes
    const ts = f[iTs];
    if (!ts) continue;
    const ind = (iInd >= 0 ? f[iInd] : '') || 'unknown';
    if (!byInd.has(ind)) byInd.set(ind, []);
    byInd.get(ind).push({ ts: ts.replace(' ', 'T'), lat, lng: lon });
  }
  for (const pts of byInd.values()) pts.sort((a, b) => a.ts.localeCompare(b.ts));
  return byInd;
}

// Thin by keeping points spaced by at least an even time stride, always keeping
// first + last, so the animated replay stays smooth without shipping 20k rows.
function thin(points, maxPoints) {
  if (points.length <= maxPoints) return points.slice();
  const stride = (points.length - 1) / (maxPoints - 1);
  const out = [];
  for (let i = 0; i < maxPoints; i++) out.push(points[Math.round(i * stride)]);
  // Dedup consecutive identical picks from rounding.
  return out.filter((p, i) => i === 0 || p !== out[i - 1]);
}

function withCumulativeKm(points) {
  let km = 0;
  return points.map((p, i) => {
    if (i > 0) km += haversineKm(points[i - 1], p);
    return { ...p, km: Math.round(km) };
  });
}

function emitSql(ctx) {
  const { doi, item, license, attribution, sourceId, studyId, studyUrl, animals, category } = ctx;
  const L = [];
  L.push(`-- ============================================================================`);
  L.push(`-- Wanderwild ingest — ${meta(item, 'dc.title')}`);
  L.push(`-- DOI ${doi} · license ${license.toUpperCase()} · generated by tools/ingest`);
  L.push(`-- Coordinates are REAL, taken directly from the Movebank CSV.`);
  if (category) L.push(`-- category: ${category}`);
  L.push(`-- ============================================================================`);
  L.push('');
  L.push(`insert into data_sources (id, provider, study_id, study_url, license, attribution_text, delay_days) values`);
  L.push(`  (${sqlStr(sourceId)}, 'movebank', ${sqlStr(studyId)}, ${sqlStr(studyUrl)}, ${sqlStr(license)}, ${sqlStr(attribution)}, 0)`);
  L.push(`on conflict (id) do update set license = excluded.license, attribution_text = excluded.attribution_text, study_url = excluded.study_url;`);
  L.push('');

  for (const a of animals) {
    const first = a.points[0];
    const last = a.points[a.points.length - 1];
    const totalKm = last.km;
    const days = Math.max(1, Math.round((Date.parse(last.ts) - Date.parse(first.ts)) / 86400000));
    L.push(`-- ${a.display} — ${a.points.length} fixes, ${totalKm} km, ${days} days (source id: ${a.localId})`);
    L.push(`insert into animals (id, species_id, name, rarity, assign_weight, tagged_geo, tagged_on, tracker_type, total_km, total_days, last_known_geo, last_known_at, data_source_id) values`);
    L.push(
      `  (${sqlStr(a.id)}, ${sqlStr(ctx.species)}, ${sqlStr(a.display)}, ${sqlStr(a.rarity)}, ${a.weight}, ` +
        `ST_SetSRID(ST_MakePoint(${first.lng}, ${first.lat}),4326)::geography, ${sqlStr(first.ts.slice(0, 10))}, 'Satellite telemetry', ` +
        `${totalKm}, ${days}, ST_SetSRID(ST_MakePoint(${last.lng}, ${last.lat}),4326)::geography, ${sqlStr(last.ts)}, ${sqlStr(sourceId)})`,
    );
    L.push(`on conflict (id) do nothing;`);
    L.push('');
    L.push(`insert into journey_points (animal_id, ts, geo, cumulative_km, source_batch) values`);
    const rows = a.points.map(
      (p) => `  (${sqlStr(a.id)}, ${sqlStr(p.ts)}, ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}),4326)::geography, ${p.km}, ${sqlStr(doi)})`,
    );
    L.push(rows.join(',\n') + ';');
    L.push('');
  }
  return L.join('\n');
}

// ------------------------------------------------------------------ main ----

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!o.doi) throw new Error('usage: node ingest-movebank.mjs <doi> --species <uuid> [options]');

  process.stderr.write(`Resolving ${o.doi} …\n`);
  const item = await resolveDoi(o.doi);
  const rights = meta(item, 'dc.rights');
  const license = licenseCode(rights);
  process.stderr.write(`  ${meta(item, 'dc.title')}\n  license: ${rights} -> ${license}\n`);
  if (license === 'REJECT') throw new Error(`license "${rights}" is non-commercial — DO NOT USE (PROJECT_SPEC §3).`);
  if (license === 'UNKNOWN') throw new Error(`could not classify license "${rights}" — verify manually before ingest.`);

  const csvBit = await findMovementCsv(item.uuid);
  process.stderr.write(`  downloading ${csvBit.name} (${(csvBit.sizeBytes / 1024).toFixed(0)} KB) …\n`);
  const csv = await downloadCsv(csvBit, o.cache);
  const byInd = parseTrack(csv);

  // Max distance between consecutive raw fixes — a big value means a signal gap
  // that would draw a straight-line "teleport" on the journey map.
  const maxRawGap = (pts) => {
    let m = 0;
    for (let i = 1; i < pts.length; i++) { const g = haversineKm(pts[i - 1], pts[i]); if (g > m) m = g; }
    return m;
  };
  const ranked = [...byInd.entries()]
    .map(([id, pts]) => ({ id, n: pts.length, gap: Math.round(maxRawGap(pts)) }))
    .sort((a, b) => b.n - a.n);
  if (o.listOnly) {
    process.stderr.write(`\nIndividuals (${ranked.length}):  fixes / maxRawGap\n`);
    for (const r of ranked.slice(0, 40)) process.stderr.write(`  ${String(r.n).padStart(6)}  ${String(r.gap).padStart(6)}km  ${r.id}\n`);
    return;
  }

  // --auto <K>: pick the K individuals with the most fixes whose track is
  // continuous (max raw gap <= --max-gap, default 600 km) — encodes the
  // "prefer a clean single journey over a gappy multi-year track" rule.
  let chosen;
  if (o.names.length) {
    chosen = o.names;
  } else if (o.auto) {
    const limit = o.maxGap ?? 600;
    const skip = new Set(o.exclude || []);
    const clean = ranked.filter((r) => r.gap <= limit && r.n >= 60 && !skip.has(r.id));
    if (!clean.length) throw new Error(`no individual with max gap <= ${limit} km and >= 60 fixes; raise --max-gap or inspect --list-individuals`);
    chosen = clean.slice(0, o.auto).map((r) => r.id);
    process.stderr.write(`  auto-picked ${chosen.length}/${o.auto} (gap<=${limit}km): ${chosen.join(', ')}\n`);
  } else {
    chosen = [ranked[0].id];
  }
  const citation = meta(item, 'dc.identifier.citation');
  const attribution =
    license === 'cc0'
      ? `Tracking data (CC0): ${citation || meta(item, 'dc.title')}`
      : `Tracking data (CC-BY) — you must credit: ${citation || meta(item, 'dc.title')}`;
  const sourceId = o.sourceId || uuidFromString(o.doi);
  const studyUrl = `https://doi.org/${o.doi.replace(/^doi:/, '')}`;

  const animals = chosen.map((localId) => {
    const raw = byInd.get(localId);
    if (!raw) throw new Error(`individual "${localId}" not found. Run with --list-individuals to see options.`);
    const points = withCumulativeKm(thin(raw, o.maxPoints));
    return {
      localId,
      display: o.renames[localId] || localId,
      id: uuidFromString(`${o.doi}#${localId}`),
      rarity: o.rarity,
      weight: o.weight ?? DEFAULT_WEIGHT[o.rarity] ?? 100,
      points,
    };
  });

  for (const a of animals) {
    process.stderr.write(`  ${a.display}: ${a.points.length} pts, ${a.points[a.points.length - 1].km} km\n`);
  }

  if (o.dryRun) {
    process.stderr.write('\n(dry run — no SQL written)\n');
    return;
  }

  const sql = emitSql({
    doi: o.doi, item, license, attribution, sourceId,
    studyId: meta(item, 'mdr.study.id'), studyUrl,
    species: o.species, animals, category: o.category,
  });
  if (!o.species) process.stderr.write('\n⚠ no --species given: species_id will be NULL and inserts will fail against the FK. Provide --species <uuid>.\n');

  const outPath = o.out || path.join(HERE, 'out', `${slugify(meta(item, 'dc.title') || o.doi)}.sql`);
  mkdirSync(path.dirname(outPath), { recursive: true });
  writeFileSync(outPath, sql);
  process.stderr.write(`\nWrote ${outPath} (${animals.length} animal(s), ${animals.reduce((s, a) => s + a.points.length, 0)} points)\n`);
}

main().catch((e) => {
  process.stderr.write(`Error: ${e.message}\n`);
  process.exit(1);
});
