# Wanderling — Supabase backend

Database schema, seed data, and core server-side functions. Full design lives in
[`../docs/BACKEND_ARCHITECTURE.md`](../docs/BACKEND_ARCHITECTURE.md).

## Layout
```
supabase/
  migrations/
    0001_init.sql        schema: enums, tables, indexes, RLS, signup trigger
    0002_functions.sql   claim_animal() (scan → weighted reveal) + get_journey()
  seed.sql               2 species, 3 animals, Lola's track, products, claim codes
```

## Apply it

**Hosted (Supabase Cloud, EU region):** paste `0001` → `0002` → `seed.sql` into the
SQL Editor in order, or use the CLI linked to your project:
```bash
supabase link --project-ref <your-ref>
supabase db push          # applies migrations/
# then run seed.sql once via the SQL editor or: psql "$DATABASE_URL" -f supabase/seed.sql
```

`authenticated` and `anon` roles and the `auth` schema already exist on Supabase —
no stubbing needed there.

## Validate locally (throwaway PostGIS)
Supabase-specific bits (`auth.users`, `auth.uid()`, `authenticated`/`anon` roles) must be
stubbed on vanilla Postgres. This exact flow was used to verify the migrations:
```bash
docker run -d --name ww_pg -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=wanderling postgis/postgis:16-3.4
# create schema auth + auth.users + auth.uid(); create role authenticated; create role anon;
# then psql the two migrations + seed.sql with -v ON_ERROR_STOP=1
```

## Core functions
- **`claim_animal(code text) → json`** — the scan→reveal core. Validates an unclaimed code,
  weighted-random assigns an eligible animal (Efraimidis–Spirakis; legendary = low
  `assign_weight`), excludes animals the user already owns, records the adoption, marks the
  code claimed, returns the reveal payload. `SECURITY DEFINER`, `authenticated`-only.
- **`get_journey(animal_id uuid, max_points int) → json`** — downsampled polyline + milestones
  for the map, so the client never pulls raw points. Public.

## Notes / TODO before launch
- Replace placeholder `data_sources` rows with the real, license-verified studies.
  **CC-BY-NC data is not permitted** (commercial use); render `attribution_text` for CC-BY.
- `total_km` / `total_days` / `last_known_*` on `animals` are cached — recompute in the
  ingestion job, not by hand.
- Codes in `seed.sql` are human-readable for testing; production codes must be high-entropy.
