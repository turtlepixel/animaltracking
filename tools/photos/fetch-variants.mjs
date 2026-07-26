// Source several distinct, correctly-identified photos per species from
// iNaturalist (research-grade = community-verified ID), restricted to
// commercially-usable licenses (CC0 / CC-BY). Downloads them (self-hosted) and
// records attribution — CC-BY requires credit.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'assets', 'variants');
mkdirSync(OUT, { recursive: true });
const UA = 'WanderwildApp/1.0 (contact@wanderwild.example)';

// slug -> photos needed (= animal count) + iNat taxon name.
const SPECIES = [
  { slug: 'tortoise',   need: 3, taxon: 'Chelonoidis niger' },
  { slug: 'elephant',   need: 3, taxon: 'Loxodonta africana' },
  { slug: 'humpback',   need: 3, taxon: 'Megaptera novaeangliae' },
  { slug: 'osprey',     need: 3, taxon: 'Pandion haliaetus' },
  { slug: 'vulture',    need: 3, taxon: 'Cathartes aura' },
  { slug: 'loggerhead', need: 5, taxon: 'Caretta caretta' },
  { slug: 'wolf',       need: 4, taxon: 'Canis lupus' },
  // Live/recent CC0 roster (LifeWatch-INBO birds)
  { slug: 'spoonbill',    need: 1, taxon: 'Platalea leucorodia' },
  { slug: 'curlew',       need: 1, taxon: 'Numenius arquata' },
  { slug: 'lbbg',         need: 1, taxon: 'Larus fuscus' },
  { slug: 'harrier',      need: 1, taxon: 'Circus aeruginosus' },
  { slug: 'oystercatcher',need: 1, taxon: 'Haematopus ostralegus' },
  { slug: 'medgull',      need: 1, taxon: 'Ichthyaetus melanocephalus' },
  { slug: 'herringgull',  need: 2, taxon: 'Larus argentatus' },
];

async function observations(taxon) {
  const u = `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(taxon)}&quality_grade=research&photo_license=cc0,cc-by&photos=true&per_page=40&order_by=votes&order=desc`;
  const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`iNat ${r.status}`);
  return (await r.json()).results ?? [];
}

async function download(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.length > 12000 ? buf : null;
}

const credits = [];
for (const sp of SPECIES) {
  let obs;
  try {
    obs = await observations(sp.taxon);
  } catch (e) {
    process.stderr.write(`⚠ ${sp.slug}: ${e.message}\n`);
    continue;
  }
  const seen = new Set();
  let n = 0;
  for (const o of obs) {
    if (n >= sp.need) break;
    const photo = (o.photos ?? [])[0];
    if (!photo || seen.has(photo.id)) continue;
    seen.add(photo.id);
    // square -> large for a usable hero size
    const url = String(photo.url).replace(/square\.(jpe?g|png)/i, 'large.$1');
    const buf = await download(url);
    if (!buf) continue;
    n++;
    const file = `${sp.slug}-${n}.jpg`;
    writeFileSync(path.join(OUT, file), buf);
    credits.push({
      file,
      species: sp.slug,
      license: photo.license_code,
      attribution: (photo.attribution || '').replace(/&amp;/g, '&'),
      source: `https://www.inaturalist.org/photos/${photo.id}`,
    });
    process.stdout.write(`✓ ${file}  ${(buf.length / 1024).toFixed(0)}KB  ${photo.license_code}  ${(photo.attribution || '').replace(/&amp;/g, '&').slice(0, 44)}\n`);
    await new Promise((r) => setTimeout(r, 300));
  }
  if (n < sp.need) process.stderr.write(`⚠ ${sp.slug}: only ${n}/${sp.need}\n`);
}

writeFileSync(path.join(HERE, 'credits.json'), JSON.stringify(credits, null, 2));
process.stdout.write(`\nWrote credits.json (${credits.length} photos). CC-BY entries must be credited in-app.\n`);
