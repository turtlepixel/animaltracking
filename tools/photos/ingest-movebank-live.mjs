#!/usr/bin/env node
// Movebank PUBLIC JSON API -> Wanderwild DB, for the RECENT (Belgian/Dutch
// LifeWatch-INBO) bird-tracking studies. Unlike tools/ingest/ingest-movebank.mjs
// (which targets Movebank Data Repository DOIs and writes .sql files), this
// script talks to the live `movebank.org/movebank/service/public/json` API and
// writes straight to Supabase via supabase-js — including the `geography`
// columns, which Postgres/PostGIS accepts as WKT text ('POINT(lng lat)') cast
// automatically on insert (verified against this project's DB before writing
// this script: an insert with a bogus animal_id came back with a foreign-key
// violation, not a type-cast error, proving the WKT text parsed fine).
//
// Coordinates are REAL, pulled live from Movebank. Nothing is fabricated.
//
//   node ingest-movebank-live.mjs            # run the full ingest
//   node ingest-movebank-live.mjs --dry-run  # pick + report, write nothing
//
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const API = 'https://www.movebank.org/movebank/service/public/json';
const DRY_RUN = process.argv.includes('--dry-run');

// ------------------------------------------------------------------ env ----
const env = {};
for (const l of readFileSync(path.resolve(HERE, '../../supabase/.env'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// --------------------------------------------------------------- helpers ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEFAULT_WEIGHT = { common: 100, rare: 20, legendary: 2 };

const uuidFromString = (s) => {
  const h = createHash('sha1').update(s).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// Thin evenly by index, always keeping first + last.
function thin(points, maxPoints) {
  if (points.length <= maxPoints) return points.slice();
  const stride = (points.length - 1) / (maxPoints - 1);
  const out = [];
  for (let i = 0; i < maxPoints; i++) out.push(points[Math.round(i * stride)]);
  return out.filter((p, i) => i === 0 || p !== out[i - 1]);
}

async function getJSON(url, attempt = 1) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'WanderwildApp/1.0', Accept: 'application/json' } });
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    return await r.json();
  } catch (e) {
    if (attempt >= 3) throw new Error(`GET ${url} failed after ${attempt} attempts: ${e.message}`);
    await sleep(800 * attempt);
    return getJSON(url, attempt + 1);
  }
}

async function listIndividuals(studyId) {
  const data = await getJSON(`${API}?study_id=${studyId}&entity_type=individual`);
  await sleep(400);
  if (!Array.isArray(data)) throw new Error(`unexpected individual list shape for study ${studyId}: ${JSON.stringify(data).slice(0, 200)}`);
  return data.map((d) => d.local_identifier);
}

// Returns { points: [{ts,lat,lng}] sorted ascending, taxon }.
async function fetchTrack(studyId, name, maxEvents) {
  const url = `${API}?study_id=${studyId}&individual_local_identifiers=${encodeURIComponent(name)}&sensor_type=gps&max_events_per_individual=${maxEvents}`;
  const data = await getJSON(url);
  await sleep(400);
  const ind = data.individuals?.[0];
  const locs = ind?.locations ?? [];
  const points = locs
    .map((l) => ({ ts: l.timestamp, lat: l.location_lat, lng: l.location_long }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .sort((a, b) => a.ts - b.ts);
  return { points, taxon: ind?.individual_taxon_canonical_name };
}

// Pick the best individual in a study per the quality rules:
//  - >=150 fixes, span >=60 days
//  - max single-step distance AFTER thinning to <=300 pts must be <=500km
//  - prefer most recent last fix, then smallest max-step
async function pickBestIndividual(study) {
  const names = await listIndividuals(study.id);
  process.stderr.write(`  ${study.code}: ${names.length} individuals\n`);

  // Phase 1 — cheap recency probe (3 most recent events each).
  const recency = [];
  for (const name of names) {
    const { points } = await fetchTrack(study.id, name, 3);
    if (points.length) recency.push({ name, lastTs: points[points.length - 1].ts });
  }
  recency.sort((a, b) => b.lastTs - a.lastTs);
  const shortlist = recency.slice(0, Math.min(12, recency.length));

  // Phase 2 — full history for the shortlist, evaluated against the rules.
  const evaluated = [];
  const rejected = [];
  for (const cand of shortlist) {
    const { points, taxon } = await fetchTrack(study.id, cand.name, 300000);
    if (points.length < 150) { rejected.push(`${cand.name}: only ${points.length} fixes`); continue; }
    const spanDays = (points[points.length - 1].ts - points[0].ts) / 86400000;
    if (spanDays < 60) { rejected.push(`${cand.name}: span ${spanDays.toFixed(0)}d < 60d`); continue; }
    const thinned = thin(points, 300);
    let maxStep = 0;
    for (let i = 1; i < thinned.length; i++) {
      const d = haversineKm(thinned[i - 1], thinned[i]);
      if (d > maxStep) maxStep = d;
    }
    if (maxStep > 500) { rejected.push(`${cand.name}: max-step ${maxStep.toFixed(0)}km > 500km (data gap)`); continue; }
    evaluated.push({ name: cand.name, points, thinned, spanDays, maxStep, lastTs: points[points.length - 1].ts, taxon });
  }

  if (!evaluated.length) {
    throw new Error(`${study.code}: no individual passes quality rules. Rejected: ${rejected.join('; ') || '(none reached evaluation)'}`);
  }
  evaluated.sort((a, b) => b.lastTs - a.lastTs || a.maxStep - b.maxStep);
  const winner = evaluated[0];
  process.stderr.write(
    `  ${study.code}: picked ${winner.name} (${winner.points.length} raw fixes, ${winner.spanDays.toFixed(0)}d span, ` +
      `max-step ${winner.maxStep.toFixed(1)}km) — rejected ${rejected.length}/${shortlist.length} shortlisted\n`,
  );
  if (winner.taxon !== study.expectedTaxon) {
    process.stderr.write(`  ⚠ ${study.code}: taxon mismatch — expected ${study.expectedTaxon}, got ${winner.taxon}\n`);
  }
  return winner;
}

function withCumulativeKm(points) {
  let km = 0;
  return points.map((p, i) => {
    if (i > 0) km += haversineKm(points[i - 1], p);
    return { ...p, km };
  });
}

// -------------------------------------------------------- editorial data ----
// Species — fixed uuids so re-runs are idempotent. IUCN statuses researched
// against the current (2023-2024 assessment cycle) IUCN Red List entries.
const SPECIES = {
  spoonbill: {
    id: '44444444-4444-4444-8444-000000000001',
    common_name: 'Eurasian spoonbill',
    scientific_name: 'Platalea leucorodia',
    category: 'air',
    iucn_status: 'LC',
    habitat: 'Shallow wetlands, estuaries, tidal mudflats and lagoons; nests colonially in reedbeds and low trees or shrubs, often on islands safe from ground predators.',
    diet: 'Small fish, crustaceans, aquatic insects and amphibians, swept up by sweeping its spoon-shaped bill side to side through shallow water.',
    range_description: 'Breeds patchily across Europe — notably Flanders, the Netherlands and the Wadden Sea — through Central Asia and East Asia; European breeders winter mainly in West Africa (Mauritania, Senegal, Guinea-Bissau) and around the Mediterranean and Iberia.',
    threats: [
      { name: 'Wetland drainage and habitat loss', severity: 45 },
      { name: 'Disturbance at breeding colonies', severity: 30 },
      { name: 'Pollution and reduced water quality', severity: 35 },
      { name: 'Illegal hunting on migration in parts of the Mediterranean', severity: 25 },
    ],
    fun_facts: [
      'Feeds by swinging its spoon-shaped bill side-to-side through shallow water, detecting prey by touch rather than sight.',
      'Belgian and Dutch breeding colonies have been colour-ringed and GPS-tracked for decades, revealing individual migration routes all the way to West Africa.',
      'Nearly wiped out in northwest Europe by the early 20th century, the spoonbill has recovered thanks to protected reedbed reserves in the Netherlands and Flanders.',
    ],
    conservation_notes: 'Reduced to a single Dutch colony in the early 1900s after centuries of drainage and hunting, the Eurasian spoonbill has rebounded strongly across the Wadden Sea and Flanders thanks to wetland protection, and is now assessed as Least Concern — though it still depends on a handful of protected colonies.',
  },
  curlew: {
    id: '44444444-4444-4444-8444-000000000002',
    common_name: 'Eurasian curlew',
    scientific_name: 'Numenius arquata',
    category: 'air',
    iucn_status: 'NT',
    habitat: 'Breeds on upland moorland, bogs and damp grassland; winters on estuaries, tidal mudflats and coastal marshes.',
    diet: 'Probes soft mud and soil with its long, down-curved bill for worms, molluscs, crustaceans and other invertebrates.',
    range_description: 'Breeds across temperate Europe and Asia, including remaining lowland populations in Flanders; European breeders winter along Atlantic and North Sea coastlines from Britain to West Africa.',
    threats: [
      { name: 'Loss and drainage of breeding wetlands and moorland', severity: 55 },
      { name: 'Agricultural intensification reducing nest survival', severity: 50 },
      { name: 'Predation of ground nests, elevated by habitat fragmentation', severity: 40 },
      { name: 'Coastal development reducing wintering estuary habitat', severity: 30 },
    ],
    fun_facts: [
      "Europe's largest wading bird, with a down-curved bill up to 15 cm long used to probe deep into soft mud for prey.",
      'Its bubbling, rising call is one of the most evocative sounds of European moorland and coastal marshes.',
      'Steep declines in lowland breeding populations across Belgium and the Netherlands have made the curlew a conservation priority; GPS tracking like this helps pinpoint pressures on the remaining nests.',
    ],
    conservation_notes: 'Curlew numbers have fallen sharply across lowland Western Europe as damp grasslands were drained and intensified for agriculture, prompting the IUCN to list the species as Near Threatened in 2015. Flemish and Dutch conservationists now use GPS tracking, predator-proof fencing and habitat restoration to protect the remaining breeding pairs.',
  },
  lbbg: {
    id: '44444444-4444-4444-8444-000000000003',
    common_name: 'Lesser black-backed gull',
    scientific_name: 'Larus fuscus',
    category: 'air',
    iucn_status: 'LC',
    habitat: 'Coastal cliffs, dunes, saltmarsh and increasingly urban rooftops for breeding; forages over open water, farmland, landfill sites and coastal mudflats.',
    diet: 'Highly opportunistic — fish, marine invertebrates, eggs and chicks of other birds, earthworms, and human food waste at landfills and in urban areas.',
    range_description: 'Breeds around the North Sea and Baltic, including large Belgian and Dutch colonies; winters from Western Europe south to West Africa, though a growing share now short-stops and winters in Belgium and Britain year-round.',
    threats: [
      { name: 'Declining fish discards and marine food supply', severity: 35 },
      { name: 'Avian influenza outbreaks in dense colonies', severity: 50 },
      { name: 'Habitat loss at coastal breeding sites', severity: 30 },
      { name: 'Human-wildlife conflict from urban rooftop nesting', severity: 20 },
    ],
    fun_facts: [
      'One of the most intensively GPS-tracked gulls in the world — Belgian and Dutch studies have shown individual birds commuting over 100 km a day between colony and feeding grounds.',
      'Increasingly nests on flat urban rooftops, a behaviour barely recorded before the late 20th century.',
      'Migratory habits vary hugely between individuals: some birds winter in West Africa while colony neighbours now stay in Belgium year-round.',
    ],
    conservation_notes: 'Widespread and adaptable, the lesser black-backed gull is assessed as Least Concern, but recent avian influenza outbreaks have caused serious mortality at some large North Sea colonies, and long-term GPS tracking studies like this one help researchers monitor colony health and shifting migration behaviour.',
  },
  harrier: {
    id: '44444444-4444-4444-8444-000000000004',
    common_name: 'Western marsh harrier',
    scientific_name: 'Circus aeruginosus',
    category: 'air',
    iucn_status: 'LC',
    habitat: 'Extensive reedbeds, marshes and wetland edges; also hunts low over adjacent farmland and grassland.',
    diet: 'Small mammals, birds, amphibians and large insects, hunted in a slow, low, quartering flight over reedbeds and fields.',
    range_description: "Breeds across most of Europe and western Asia, including reedbed strongholds in Flanders, Antwerp and the Netherlands' Groningen region; European birds winter from southern Europe to sub-Saharan Africa.",
    threats: [
      { name: 'Historic pesticide contamination and persecution', severity: 30 },
      { name: 'Loss and fragmentation of reedbed habitat', severity: 40 },
      { name: 'Collision with power lines and wind turbines', severity: 25 },
      { name: 'Disturbance at nest sites during breeding season', severity: 20 },
    ],
    fun_facts: [
      "Europe's largest harrier, identifiable by its slow, low, tilting flight as it quarters reedbeds for prey.",
      'Recovered strongly across northwest Europe since the pesticide-driven declines of the mid-20th century.',
      'GPS tracking of Belgian and Dutch birds has shown that some individuals migrate as far as West Africa while others stay resident year-round.',
    ],
    conservation_notes: 'Nearly eliminated from parts of northwest Europe by organochlorine pesticides and wetland drainage in the mid-20th century, the western marsh harrier has recovered strongly and recolonised reedbeds across Flanders and the Netherlands; it is now assessed as Least Concern, though it remains dependent on protected wetland reserves.',
  },
  oystercatcher: {
    id: '44444444-4444-4444-8444-000000000005',
    common_name: 'Eurasian oystercatcher',
    scientific_name: 'Haematopus ostralegus',
    category: 'air',
    iucn_status: 'NT',
    habitat: 'Coastal mudflats, sandy and rocky shores, saltmarsh and estuaries; increasingly breeds inland along rivers and on flat rooftops.',
    diet: 'Mussels, cockles and other bivalves prised or hammered open with its strong orange bill, plus worms and other invertebrates.',
    range_description: 'Breeds along European coasts — with the Westerschelde estuary on the Netherlands/Belgium border a major stronghold — and western Asia; winters on estuaries from Britain and the Wadden Sea to West Africa.',
    threats: [
      { name: 'Shellfish overharvesting reducing food supply', severity: 45 },
      { name: 'Loss of intertidal feeding habitat to coastal development', severity: 45 },
      { name: 'Disturbance of nests and roosts by recreation and industry', severity: 35 },
      { name: 'Flooding of nests from sea-level rise and storm surges', severity: 30 },
    ],
    fun_facts: [
      "Uses one of two bill techniques passed down within family lines — 'stabbers' prise open bivalve shells while 'hammerers' smash them open.",
      'The Westerschelde estuary tracked in this study is one of the most important oystercatcher wintering and feeding grounds in Europe.',
      'Can live over 40 years, one of the longest lifespans of any wading bird.',
    ],
    conservation_notes: 'Long-term declines linked to commercial shellfish harvesting and the loss of intertidal habitat led the IUCN to list the oystercatcher as Near Threatened in 2015. The Westerschelde and Wadden Sea estuaries are protected Natura 2000 sites, and GPS tracking studies like this one inform how shellfish fisheries and coastal development are managed around the remaining feeding grounds.',
  },
  medgull: {
    id: '44444444-4444-4444-8444-000000000006',
    common_name: 'Mediterranean gull',
    scientific_name: 'Ichthyaetus melanocephalus',
    category: 'air',
    iucn_status: 'LC',
    habitat: 'Coastal lagoons, saltpans, estuaries and sandy or shingle islands for breeding; forages over open water, beaches, farmland and urban waterfronts in winter.',
    diet: 'Small fish, marine invertebrates, insects and earthworms; readily scavenges around ports, beaches and farmland.',
    range_description: 'Historically restricted to the Black Sea, the Mediterranean gull has expanded dramatically northwest since the mid-20th century and now breeds around the North Sea, including growing colonies near Antwerp; winters along Atlantic and Mediterranean coasts.',
    threats: [
      { name: 'Predation and flooding at low-lying coastal colonies', severity: 35 },
      { name: 'Habitat loss at saltpan and lagoon breeding sites', severity: 30 },
      { name: 'Disturbance from coastal recreation', severity: 25 },
      { name: 'Avian influenza outbreaks in dense colonies', severity: 35 },
    ],
    fun_facts: [
      'Went from a rare Black Sea specialist to one of Europe’s fastest-expanding gulls, colonising Belgium and the Netherlands only in the late 20th century.',
      'Told apart from the similar black-headed gull by its jet-black (not brown) breeding hood and blood-red bill.',
      'GPS tracking of Antwerp-area birds like this one has helped map the new wintering and stopover sites used as the species keeps expanding its range.',
    ],
    conservation_notes: "One of Europe's clearest range-expansion stories: from a small Black Sea population, the Mediterranean gull has colonised coastlines as far as Belgium, the Netherlands and Britain over the last 60 years, and is now assessed as Least Concern, though dense new colonies remain vulnerable to flooding and disease.",
  },
  herringgull: {
    id: '44444444-4444-4444-8444-000000000007',
    common_name: 'European herring gull',
    scientific_name: 'Larus argentatus',
    category: 'air',
    iucn_status: 'LC',
    habitat: 'Coasts, estuaries, harbours and increasingly rooftops in coastal towns; forages at sea, on beaches, farmland and at landfill sites.',
    diet: 'Fish, crabs, molluscs and worms, plus whatever it can scavenge — a famously adaptable opportunist.',
    range_description: 'Breeds around the coasts of northern and western Europe, including the Belgian and Dutch North Sea coast where this bird was tagged; many birds stay near their colonies year-round while others move south in winter.',
    threats: [
      { name: 'Steep breeding declines in northwest Europe', severity: 60 },
      { name: 'Landfill closures removing a major food source', severity: 40 },
      { name: 'Avian influenza outbreaks in dense colonies', severity: 45 },
      { name: 'Conflict with people at urban rooftop colonies', severity: 30 },
    ],
    fun_facts: [
      'The red spot on an adult’s bill is a feeding trigger — chicks peck at it to make the parent bring up food, a discovery that won Niko Tinbergen a Nobel Prize.',
      'Drums its feet on wet ground in a "rain dance" to trick earthworms into surfacing.',
      'Can live more than 30 years, and pairs often return to the same nest site season after season.',
    ],
    conservation_notes: 'Listed as Least Concern globally, but that hides a sharp regional decline: breeding numbers in northwest Europe have fallen steeply enough that the species is red-listed in the UK. GPS studies like this one track how gulls shifted feeding between the sea, farmland and landfill as waste sites closed.',
  },
};

// Studies — the 7 verified-CC0 LifeWatch/INBO bird-tracking studies.
const STUDIES = [
  {
    id: 2313947453, code: 'SPOONBILL_VLAANDEREN', speciesKey: 'spoonbill', expectedTaxon: 'Platalea leucorodia',
    animalName: 'Wilma', rarity: 'rare', taggedPlace: 'Flanders, Belgium',
  },
  {
    id: 1841091905, code: 'CURLEW_VLAANDEREN', speciesKey: 'curlew', expectedTaxon: 'Numenius arquata',
    animalName: 'Pip', rarity: 'common', taggedPlace: 'Flanders, Belgium',
  },
  {
    id: 2298738353, code: 'LBBG_ADULT', speciesKey: 'lbbg', expectedTaxon: 'Larus fuscus',
    animalName: 'Finn', rarity: 'common', taggedPlace: 'Belgian North Sea coast',
  },
  {
    id: 922263102, code: 'H_GRONINGEN', speciesKey: 'harrier', expectedTaxon: 'Circus aeruginosus',
    animalName: 'Hazel', rarity: 'rare', taggedPlace: 'Groningen, Netherlands',
  },
  {
    id: 938783961, code: 'MH_ANTWERPEN', speciesKey: 'harrier', expectedTaxon: 'Circus aeruginosus',
    animalName: 'Merel', rarity: 'common', taggedPlace: 'Antwerp, Belgium',
  },
  {
    id: 1099562810, code: 'O_WESTERSCHELDE', speciesKey: 'oystercatcher', expectedTaxon: 'Haematopus ostralegus',
    animalName: 'Ollie', rarity: 'common', taggedPlace: 'Westerschelde estuary, Netherlands',
  },
  {
    id: 1609400843, code: 'MEDGULL_ANTWERPEN', speciesKey: 'medgull', expectedTaxon: 'Ichthyaetus melanocephalus',
    animalName: 'Bo', rarity: 'common', taggedPlace: 'Antwerp, Belgium',
  },
  // Studies still transmitting TODAY — these give the app genuinely live animals.
  {
    id: 1258895879, code: 'DELTATRACK', speciesKey: 'herringgull', expectedTaxon: 'Larus argentatus',
    animalName: 'Storm', rarity: 'rare', taggedPlace: 'Delta region, Netherlands',
  },
  {
    id: 2217728245, code: 'HG_JUVENILE', speciesKey: 'herringgull', expectedTaxon: 'Larus argentatus',
    animalName: 'Skip', rarity: 'common', taggedPlace: 'Belgian North Sea coast',
  },
];

// ------------------------------------------------------------------ main ----
async function main() {
  process.stderr.write(`Ingesting ${STUDIES.length} live Movebank studies (dry-run: ${DRY_RUN})...\n\n`);

  const results = [];
  const rejectedStudies = [];

  for (const study of STUDIES) {
    let winner;
    try {
      winner = await pickBestIndividual(study);
    } catch (e) {
      rejectedStudies.push(`${study.code}: ${e.message}`);
      process.stderr.write(`  ✗ ${study.code}: ${e.message}\n`);
      continue;
    }

    const thinnedWithKm = withCumulativeKm(winner.thinned);
    const first = thinnedWithKm[0];
    const last = thinnedWithKm[thinnedWithKm.length - 1];
    const totalKm = last.km;
    const totalDays = Math.max(1, Math.round((last.ts - first.ts) / 86400000));

    const animalId = uuidFromString(`movebank-live#${study.id}#${winner.name}`);
    const dataSourceId = uuidFromString(`movebank-live-study#${study.id}`);

    results.push({
      study, winner, thinnedWithKm, first, last, totalKm, totalDays, animalId, dataSourceId,
    });
  }

  if (!results.length) {
    process.stderr.write('\nNo studies produced a usable animal. Aborting before any writes.\n');
    process.exit(1);
  }

  if (DRY_RUN) {
    process.stderr.write('\n(dry run — no DB writes)\n');
    for (const r of results) {
      process.stderr.write(
        `${r.study.animalName.padEnd(8)} ${r.study.code.padEnd(20)} ${String(r.thinnedWithKm.length).padStart(4)} pts  ${String(Math.round(r.totalKm)).padStart(6)} km  ${r.totalDays}d\n`,
      );
    }
    return;
  }

  // --------------------------------------------------------------- species ----
  const speciesKeysUsed = [...new Set(results.map((r) => r.study.speciesKey))];
  const speciesRows = speciesKeysUsed.map((k) => ({ id: SPECIES[k].id, ...SPECIES[k] }));
  for (const row of speciesRows) delete row.id_dup; // no-op, keeps shape obvious
  const { error: spErr } = await db.from('species').upsert(
    speciesRows.map(({ id, common_name, scientific_name, category, iucn_status, habitat, diet, range_description, threats, fun_facts, conservation_notes }) => ({
      id, common_name, scientific_name, category, iucn_status, habitat, diet, range_description, threats, fun_facts, conservation_notes,
    })),
    { onConflict: 'id', ignoreDuplicates: true },
  );
  if (spErr) throw new Error(`species upsert: ${spErr.message}`);
  process.stderr.write(`\nUpserted ${speciesRows.length} species.\n`);

  // ----------------------------------------------------------- data_sources ----
  for (const r of results) {
    const studyUrl = `https://www.movebank.org/cms/webapp?gwt_fragment=page=studies,path=study${r.study.id}`;
    const attribution = `Tracking data (CC0): ${r.study.code} — ${SPECIES[r.study.speciesKey].common_name} tracking network, Research Institute for Nature and Forest (INBO) / LifeWatch Belgium, via Movebank study ${r.study.id}.`;
    const { error } = await db.from('data_sources').upsert(
      {
        id: r.dataSourceId,
        provider: 'movebank',
        study_id: String(r.study.id),
        study_url: studyUrl,
        license: 'cc0',
        attribution_text: attribution,
        delay_days: 30,
      },
      { onConflict: 'id' },
    );
    if (error) throw new Error(`data_sources upsert (${r.study.code}): ${error.message}`);
  }
  process.stderr.write(`Upserted ${results.length} data_sources (delay_days=30).\n`);

  // ---------------------------------------------------------------- animals ----
  for (const r of results) {
    const { study, animalId, dataSourceId, first, last, totalKm, totalDays, winner } = r;
    const { error } = await db.from('animals').upsert(
      {
        id: animalId,
        species_id: SPECIES[study.speciesKey].id,
        name: study.animalName,
        rarity: study.rarity,
        assign_weight: DEFAULT_WEIGHT[study.rarity],
        tagged_geo: `POINT(${first.lng} ${first.lat})`,
        tagged_place: study.taggedPlace,
        tagged_on: new Date(first.ts).toISOString().slice(0, 10),
        tracker_type: `GPS/GSM tag ${winner.name} — INBO/LifeWatch (Movebank study ${study.id})`,
        total_km: Math.round(totalKm),
        total_days: totalDays,
        last_known_geo: `POINT(${last.lng} ${last.lat})`,
        last_known_at: new Date(last.ts).toISOString(),
        data_source_id: dataSourceId,
        is_assignable: true,
      },
      { onConflict: 'id' },
    );
    if (error) throw new Error(`animals upsert (${study.animalName}): ${error.message}`);
  }
  process.stderr.write(`Upserted ${results.length} animals.\n`);

  // ---------------------------------------------------------- journey_points ----
  for (const r of results) {
    const { study, animalId, thinnedWithKm } = r;
    const { error: delErr } = await db.from('journey_points').delete().eq('animal_id', animalId);
    if (delErr) throw new Error(`journey_points delete (${study.animalName}): ${delErr.message}`);

    const rows = thinnedWithKm.map((p) => ({
      animal_id: animalId,
      ts: new Date(p.ts).toISOString(),
      geo: `POINT(${p.lng} ${p.lat})`,
      cumulative_km: Math.round(p.km * 10) / 10,
      source_batch: `movebank-live-study-${study.id}`,
    }));
    const CHUNK = 500;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const { error } = await db.from('journey_points').insert(rows.slice(i, i + CHUNK));
      if (error) throw new Error(`journey_points insert (${study.animalName}): ${error.message}`);
    }
    process.stderr.write(`  ${study.animalName}: inserted ${rows.length} journey_points\n`);
  }

  // ------------------------------------------------------------- milestones ----
  process.stderr.write('\nGenerating milestones...\n');
  try {
    const out = execFileSync('node', ['gen-milestones.mjs'], { cwd: HERE, encoding: 'utf8' });
    process.stderr.write(out);
  } catch (e) {
    process.stderr.write(`⚠ gen-milestones.mjs failed: ${e.message}\n`);
  }

  // -------------------------------------------------------------- verify ----
  process.stderr.write('\n--- Verification (queried back from DB) ---\n');
  for (const r of results) {
    const { data: animal, error: aErr } = await db
      .from('animals')
      .select('name, total_km, total_days, tagged_on, last_known_at, species:species(common_name)')
      .eq('id', r.animalId)
      .single();
    const { count } = await db.from('journey_points').select('id', { count: 'exact', head: true }).eq('animal_id', r.animalId);
    if (aErr) { process.stderr.write(`  ✗ ${r.study.animalName}: verify failed: ${aErr.message}\n`); continue; }
    process.stderr.write(
      `  ${animal.name.padEnd(8)} ${(animal.species?.common_name ?? '?').padEnd(24)} ${String(count).padStart(4)} pts  ${String(animal.total_km).padStart(6)} km  ` +
        `${animal.tagged_on} → ${animal.last_known_at?.slice(0, 10)}  max-step ${r.winner.maxStep.toFixed(1)}km\n`,
    );
  }

  if (rejectedStudies.length) {
    process.stderr.write(`\nRejected studies:\n${rejectedStudies.map((s) => `  - ${s}`).join('\n')}\n`);
  }
  process.stderr.write('\nDone.\n');
}

main().catch((e) => {
  process.stderr.write(`\nError: ${e.stack || e.message}\n`);
  process.exit(1);
});
