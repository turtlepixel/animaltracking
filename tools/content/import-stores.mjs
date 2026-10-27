#!/usr/bin/env node
// Load retailers into the store locator from a CSV file:
//
//   node import-stores.mjs stores.csv
//
// Columns (header row required): name,address,city,country,lat,lng,url,phone
// Rows are upserted on (name, city), so re-running updates in place. Writes to
// the LIVE database. Needs migration 0013 and supabase/.env.

import { readFileSync } from 'node:fs';
import { serviceClient } from './env.mjs';
import { parseStoresCsv } from './stores-csv.mjs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node import-stores.mjs <stores.csv>');
  process.exit(1);
}

const { rows, errors } = parseStoresCsv(readFileSync(file, 'utf8'));
for (const e of errors) console.error(`  ! line ${e.line}: ${e.message}`);
if (rows.length === 0) {
  console.error('No valid rows — nothing imported.');
  process.exit(1);
}

const db = serviceClient();
const { error } = await db.from('stores').upsert(rows, { onConflict: 'name,city' });
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Imported ${rows.length} store(s); skipped ${errors.length} invalid row(s).`);
