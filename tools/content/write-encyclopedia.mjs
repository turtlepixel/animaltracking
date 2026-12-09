#!/usr/bin/env node
// Load the encyclopedia (fact cards, quizzes, topic pages) from
// tools/content/encyclopedia/{species,topics}/*.json. Every file is checked
// first (encyclopedia.mjs); one bad file stops the whole run. Dry run by
// default: it prints everything as Markdown for review.
//
//   node write-encyclopedia.mjs                   # print (review copy)
//   node write-encyclopedia.mjs > encyclopedia/REVIEW.md
//   node write-encyclopedia.mjs --write           # save to the LIVE database
//
// Needs migration 0017 and supabase/.env. Each subject's cards and questions
// are replaced as a whole; quiz passes are never touched.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serviceClient } from './env.mjs';
import { validateContent } from './encyclopedia.mjs';

const WRITE = process.argv.includes('--write');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, 'encyclopedia');

function load(dir) {
  const full = path.join(ROOT, dir);
  let names = [];
  try {
    names = readdirSync(full).filter((n) => n.endsWith('.json'));
  } catch {
    return [];
  }
  return names.sort().map((n) => ({ name: `${dir}/${n}`, data: JSON.parse(readFileSync(path.join(full, n), 'utf8')) }));
}

const files = [...load('species'), ...load('topics')];
let bad = 0;
for (const f of files) {
  const errors = validateContent(f.data);
  if (errors.length) {
    bad++;
    console.error(`${f.name}:\n  - ${errors.join('\n  - ')}`);
  }
}
if (bad) {
  console.error(`\n${bad} file(s) need fixing. Nothing written.`);
  process.exit(1);
}

const db = serviceClient();
const { data: species, error } = await db.from('species').select('id, common_name');
if (error) {
  console.error(error.message);
  process.exit(1);
}
const idOf = new Map(species.map((s) => [s.common_name, s.id]));
const unknown = new Set();
for (const f of files) {
  const names = f.data.species ? [f.data.species] : f.data.topic.species;
  for (const n of names) if (!idOf.has(n)) unknown.add(`${n} (in ${f.name})`);
}
if (unknown.size) {
  console.error(`Species not in the database:\n  - ${[...unknown].join('\n  - ')}\nNothing written.`);
  process.exit(1);
}

const cardRows = (cards, key) =>
  cards.map((c, i) => ({ ...key, position: i + 1, title: c.title, body: c.body, image: c.image ?? null, source_name: c.source_name, source_url: c.source_url }));
const quizRows = (quiz, key) =>
  quiz.map((q, i) => ({
    ...key,
    position: i + 1,
    question: q.question,
    choices: q.choices,
    answer_index: q.answer_index,
    hint: q.hint,
    explanation: q.explanation,
    source_name: q.source_name,
    source_url: q.source_url,
  }));

function print(title, f) {
  console.log(`\n## ${title}\n`);
  if (f.topic) console.log(`_${f.topic.summary}_\n\nAnimals: ${f.topic.species.join(', ')}\n`);
  console.log('### Fact cards\n');
  f.cards.forEach((c, i) => console.log(`${i + 1}. **${c.title}** ${c.body}\n   _Source: ${c.source_name}, ${c.source_url}_`));
  console.log('\n### Quiz\n');
  f.quiz.forEach((q, i) => {
    console.log(`${i + 1}. ${q.question}`);
    q.choices.forEach((c, j) => console.log(`   - ${j === q.answer_index ? `**${c}** (right)` : c}`));
    console.log(`   - Hint: ${q.hint}\n   - Explanation: ${q.explanation}\n   - _Source: ${q.source_name}, ${q.source_url}_`);
  });
}

async function replace(table, match, rows) {
  const del = await db.from(table).delete().match(match);
  if (del.error) throw new Error(`${table} delete: ${del.error.message}`);
  const ins = await db.from(table).insert(rows);
  if (ins.error) throw new Error(`${table} insert: ${ins.error.message}`);
}

console.log('# Encyclopedia content for review\n');
console.log('Every fact card and quiz question, with its source. The right answer is in bold.');

let written = 0;
try {
  for (const { data: f } of files.filter((x) => x.data.topic)) {
    const t = f.topic;
    print(`Topic: ${t.title}`, f);
    if (!WRITE) continue;
    const row = { id: t.id, title: t.title, summary: t.summary, biome: t.biome ?? null, icon: t.icon, tone: t.tone, species_ids: t.species.map((n) => idOf.get(n)), position: t.position };
    if (t.hero_image) row.hero_image = t.hero_image;
    const up = await db.from('topics').upsert(row);
    if (up.error) throw new Error(`topics upsert: ${up.error.message}`);
    await replace('learn_cards', { topic_id: t.id }, cardRows(f.cards, { topic_id: t.id }));
    await replace('quiz_questions', { topic_id: t.id }, quizRows(f.quiz, { topic_id: t.id }));
    written++;
  }
  for (const { data: f } of files.filter((x) => x.data.species)) {
    const id = idOf.get(f.species);
    print(f.species, f);
    if (!WRITE) continue;
    await replace('learn_cards', { species_id: id }, cardRows(f.cards, { species_id: id }));
    await replace('quiz_questions', { species_id: id }, quizRows(f.quiz, { species_id: id }));
    written++;
  }
} catch (e) {
  const msg = String(e.message ?? e);
  console.error(/does not exist|schema cache/.test(msg) ? `${msg}\nApply supabase/migrations/0017_encyclopedia.sql first.` : msg);
  process.exit(1);
}

console.error(`\n${files.length} file(s).` + (WRITE ? ` Wrote ${written}.` : ' Dry run — nothing written (pass --write).'));
