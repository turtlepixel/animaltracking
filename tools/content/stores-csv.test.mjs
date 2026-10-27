import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseStoresCsv } from './stores-csv.mjs';

const HEADER = 'name,address,city,country,lat,lng,url,phone';

test('parses a valid row, empty optionals become null', () => {
  const { rows, errors } = parseStoresCsv(`${HEADER}\nPet Corner,,Tiranë,Albania,41.3275,19.8187,,\n`);
  assert.deepEqual(errors, []);
  assert.deepEqual(rows, [{ name: 'Pet Corner', address: null, city: 'Tiranë', country: 'Albania', lat: 41.3275, lng: 19.8187, url: null, phone: null }]);
});

test('handles quoted fields with commas', () => {
  const { rows } = parseStoresCsv(`${HEADER}\n"Shop, Ltd","Rr. 1, No. 2",Durrës,Albania,41.32,19.44,https://x.al,+355 1\n`);
  assert.equal(rows[0].name, 'Shop, Ltd');
  assert.equal(rows[0].address, 'Rr. 1, No. 2');
});

test('rejects rows with missing fields or bad coordinates', () => {
  const { rows, errors } = parseStoresCsv(`${HEADER}\n,,Tiranë,Albania,41,19,,\nX,,Y,Z,91,0,,\nA,,B,C,abc,1,,\n`);
  assert.equal(rows.length, 0);
  assert.deepEqual(errors.map((e) => e.line), [2, 3, 4]);
});
