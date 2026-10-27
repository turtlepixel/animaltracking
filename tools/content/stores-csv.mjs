// Parse and validate the store list CSV for import-stores.mjs.
// Columns: name,address,city,country,lat,lng,url,phone (header row required).

const COLUMNS = ['name', 'address', 'city', 'country', 'lat', 'lng', 'url', 'phone'];

/** Split one CSV line, honouring double-quoted fields ("" is a literal quote). */
function splitLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseStoresCsv(text) {
  const lines = text.split(/\r?\n/);
  const header = splitLine(lines[0] ?? '').map((h) => h.toLowerCase());
  const idx = Object.fromEntries(COLUMNS.map((c) => [c, header.indexOf(c)]));
  const rows = [];
  const errors = [];

  for (let n = 1; n < lines.length; n++) {
    if (!lines[n].trim()) continue;
    const f = splitLine(lines[n]);
    const get = (c) => (idx[c] >= 0 ? f[idx[c]] ?? '' : '');
    const lat = Number(get('lat'));
    const lng = Number(get('lng'));
    const row = {
      name: get('name'),
      address: get('address') || null,
      city: get('city'),
      country: get('country'),
      lat,
      lng,
      url: get('url') || null,
      phone: get('phone') || null,
    };
    const line = n + 1;
    if (!row.name || !row.city || !row.country) errors.push({ line, message: 'name, city and country are required' });
    else if (get('lat') === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) errors.push({ line, message: 'lat must be a number from -90 to 90' });
    else if (get('lng') === '' || !Number.isFinite(lng) || lng < -180 || lng > 180) errors.push({ line, message: 'lng must be a number from -180 to 180' });
    else rows.push(row);
  }
  return { rows, errors };
}
