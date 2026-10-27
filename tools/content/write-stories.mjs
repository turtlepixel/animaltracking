#!/usr/bin/env node
// Give every animal without a story a short, factual one built only from its
// recorded fields (see story.mjs). Dry run by default — review the output, then:
//
//   node write-stories.mjs           # print what would be written
//   node write-stories.mjs --write   # save to the LIVE database
//
// Needs migration 0008 (animals.story) and supabase/.env.

import { serviceClient } from './env.mjs';
import { composeStory } from './story.mjs';

const WRITE = process.argv.includes('--write');
const db = serviceClient();

const { data: animals, error } = await db
  .from('animals')
  .select('id, name, tagged_place, tagged_on, tracker_type, total_days, story, species:species(common_name)')
  .is('story', null)
  .order('name');
if (error) {
  console.error(error.message);
  process.exit(1);
}

let written = 0;
for (const a of animals ?? []) {
  const story = composeStory({ ...a, common_name: a.species?.common_name ?? null });
  console.log(`${a.name}: ${story}`);
  if (WRITE) {
    const { error: upErr } = await db.from('animals').update({ story }).eq('id', a.id).is('story', null);
    if (upErr) {
      console.error(`  ! ${upErr.message}`);
      continue;
    }
    written++;
  }
}

console.log(`\n${animals?.length ?? 0} animal(s) without a story.` + (WRITE ? ` Wrote ${written}.` : ' Dry run — nothing written (pass --write).'));
