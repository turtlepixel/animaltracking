-- Wanderwild full setup: run once in Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- Order matters: schema, then functions, then seed data.

-- ========== 0001_init.sql ==========
-- ============================================================================
-- Wanderwild — 0001_init.sql
-- Core schema: identity, animals/biology, journeys, commerce, conservation.
-- Target: Supabase Postgres (EU region). Geospatial via PostGIS.
-- ============================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;   -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type species_category  as enum ('sea','land','air');
create type animal_rarity     as enum ('common','rare','legendary');
create type animal_status     as enum ('active','complete','retired');
create type adoption_source   as enum ('product','digital','gift');
create type code_status       as enum ('unclaimed','claimed','void');
create type product_type      as enum ('bracelet','plush','pin','keychain','tote','bottle','card','digital');
create type order_status      as enum ('pending','paid','fulfilled','cancelled','refunded');
create type fulfillment_status as enum ('unfulfilled','processing','shipped','delivered');
create type data_license      as enum ('cc0','cc-by','partner');   -- cc-by-nc is intentionally absent: non-commercial data is not permitted
create type data_provider     as enum ('movebank','ocearch','partner','other');

-- ---------------------------------------------------------------------------
-- Identity — profile row mapped 1:1 to auth.users (the doc's "users")
-- ---------------------------------------------------------------------------
create table profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  email             text,
  display_name      text,
  locale            text default 'en',
  marketing_consent boolean default false,
  created_at        timestamptz default now()
);

-- Auto-create a profile whenever a new auth user signs up.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- Data provenance & licensing (see architecture §7 — NC data is forbidden)
-- ---------------------------------------------------------------------------
create table data_sources (
  id              uuid primary key default gen_random_uuid(),
  provider        data_provider not null,
  study_id        text,
  study_url       text,
  license         data_license not null,
  attribution_text text,                       -- REQUIRED to render in-app when license = 'cc-by'
  ingest_config   jsonb default '{}'::jsonb,
  delay_days      int default 0,               -- anti-poaching delay for live feeds (e.g. 7)
  last_synced_at  timestamptz,
  created_at      timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Species (educational content)
-- ---------------------------------------------------------------------------
create table species (
  id                uuid primary key default gen_random_uuid(),
  common_name       text not null,
  scientific_name   text,
  category          species_category not null,
  iucn_status       text,
  habitat           text,
  diet              text,
  range_description  text,
  threats           jsonb default '[]'::jsonb,  -- [{name, severity}]
  fun_facts         jsonb default '[]'::jsonb,  -- ["...", "..."]
  hero_image        text,
  range_map_image   text,
  conservation_notes text,
  created_at        timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Animals (individual tracked animals; shared across many adopters)
-- ---------------------------------------------------------------------------
create table animals (
  id             uuid primary key default gen_random_uuid(),
  species_id     uuid not null references species(id),
  name           text not null,
  rarity         animal_rarity not null default 'common',
  assign_weight  numeric not null default 1 check (assign_weight > 0),  -- higher = handed out more often
  tagged_geo     geography(Point,4326),
  tagged_place   text,
  tagged_on      date,
  tracker_type   text,
  status         animal_status not null default 'active',
  is_assignable  boolean not null default true,
  hero_image     text,
  card_art       text,
  total_km       numeric default 0,      -- cached from journey_points
  total_days     int default 0,          -- cached
  last_known_geo geography(Point,4326),
  last_known_at  timestamptz,
  data_source_id uuid references data_sources(id),
  created_at     timestamptz default now()
);
create index animals_species_idx    on animals (species_id);
create index animals_assignable_idx on animals (is_assignable, rarity);

-- ---------------------------------------------------------------------------
-- Journey points (the big table) + editorial milestones
-- ---------------------------------------------------------------------------
create table journey_points (
  id            bigint generated always as identity primary key,
  animal_id     uuid not null references animals(id) on delete cascade,
  ts            timestamptz not null,
  geo           geography(Point,4326) not null,
  cumulative_km numeric,
  source_batch  text
);
create index journey_points_animal_ts_idx on journey_points (animal_id, ts);
create index journey_points_geo_idx        on journey_points using gist (geo);

create table journey_milestones (
  id            uuid primary key default gen_random_uuid(),
  animal_id     uuid not null references animals(id) on delete cascade,
  day_number    int,
  ts            timestamptz,
  title         text not null,
  description   text,
  place_label   text,
  cumulative_km numeric
);
create index journey_milestones_animal_idx on journey_milestones (animal_id, day_number);

-- ---------------------------------------------------------------------------
-- Commerce — products, code batches, claim codes, orders
-- ---------------------------------------------------------------------------
create table products (
  id                uuid primary key default gen_random_uuid(),
  type              product_type not null,
  title             text not null,
  unlock_species_id uuid references species(id),        -- product picks the species...
  unlock_category   species_category,                    -- ...or a whole category pool
  price_cents       int not null,
  currency          text not null default 'EUR',
  variants          jsonb default '[]'::jsonb,
  description       text,
  images            jsonb default '[]'::jsonb,
  conservation_cents int default 0,
  active            boolean default true,
  created_at        timestamptz default now(),
  constraint products_unlock_chk
    check (unlock_species_id is not null or unlock_category is not null or type = 'digital')
);

create table code_batches (
  id         uuid primary key default gen_random_uuid(),
  label      text,
  count      int,
  product_id uuid references products(id),
  printed_at timestamptz,
  notes      text,
  created_at timestamptz default now()
);

create table orders (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references profiles(id),
  stripe_payment_intent text,
  status              order_status not null default 'pending',
  subtotal_cents      int default 0,
  shipping_cents      int default 0,
  tax_cents           int default 0,
  total_cents         int default 0,
  conservation_cents  int default 0,
  shipping_address    jsonb,
  fulfillment_status  fulfillment_status default 'unfulfilled',
  created_at          timestamptz default now()
);
create index orders_user_idx on orders (user_id);

create table claim_codes (
  id                    uuid primary key default gen_random_uuid(),
  code                  text not null unique,     -- high-entropy; validated via claim_animal()
  status                code_status not null default 'unclaimed',
  unlock_species_id     uuid references species(id),
  unlock_category       species_category,
  batch_id              uuid references code_batches(id),
  product_id            uuid references products(id),
  order_id              uuid references orders(id),
  claimed_by_adoption_id uuid,                     -- FK added after adoptions exists
  created_at            timestamptz default now(),
  claimed_at            timestamptz
);
create index claim_codes_status_idx on claim_codes (status);

-- ---------------------------------------------------------------------------
-- Adoptions (the unlock) + order items
-- ---------------------------------------------------------------------------
create table adoptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  animal_id       uuid not null references animals(id),
  claim_code_id   uuid references claim_codes(id),
  source          adoption_source not null default 'product',
  rarity_revealed animal_rarity,
  dedication      text,
  certificate_url text,
  adopted_at      timestamptz default now(),
  unique (user_id, animal_id)     -- one of each animal per collector
);
create index adoptions_user_idx on adoptions (user_id);

alter table claim_codes
  add constraint claim_codes_adoption_fk
  foreign key (claimed_by_adoption_id) references adoptions(id);

create table order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references orders(id) on delete cascade,
  product_id         uuid references products(id),
  variant            text,
  qty                int not null default 1,
  unit_price_cents   int not null,
  cert_addon         boolean default false,
  allocated_code_ids jsonb default '[]'::jsonb
);

-- ---------------------------------------------------------------------------
-- Conservation & engagement
-- ---------------------------------------------------------------------------
create table conservation_partners (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  region      text,
  description text,
  url         text,
  species_ids jsonb default '[]'::jsonb
);

create table donations_ledger (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid references orders(id),
  partner_id   uuid references conservation_partners(id),
  amount_cents int not null,
  allocated_at timestamptz default now()
);

create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references profiles(id) on delete cascade,
  animal_id  uuid references animals(id),
  type       text,
  title      text,
  body       text,
  sent_at    timestamptz default now(),
  read_at    timestamptz
);
create index notifications_user_idx on notifications (user_id, read_at);

-- ============================================================================
-- Row-Level Security
--   Content tables: world-readable.
--   User tables: owner-only.
--   claim_codes / batches / orders internals / ledger: no client policy
--     => RLS denies all; only the service role and SECURITY DEFINER functions touch them.
-- ============================================================================
alter table profiles              enable row level security;
alter table adoptions             enable row level security;
alter table orders                enable row level security;
alter table order_items           enable row level security;
alter table notifications         enable row level security;
alter table species               enable row level security;
alter table animals               enable row level security;
alter table journey_points        enable row level security;
alter table journey_milestones    enable row level security;
alter table products              enable row level security;
alter table conservation_partners enable row level security;
alter table data_sources          enable row level security;
alter table claim_codes           enable row level security;   -- deny-all to clients (no policy)
alter table code_batches          enable row level security;   -- deny-all
alter table donations_ledger      enable row level security;   -- deny-all

-- Profiles: self only
create policy profiles_self_select on profiles for select using (auth.uid() = id);
create policy profiles_self_update on profiles for update using (auth.uid() = id);
create policy profiles_self_insert on profiles for insert with check (auth.uid() = id);

-- Adoptions: owner reads; dedication edits by owner. Inserts happen via claim_animal() only.
create policy adoptions_owner_select on adoptions for select using (auth.uid() = user_id);
create policy adoptions_owner_update on adoptions for update using (auth.uid() = user_id);

-- Orders / items / notifications: owner
create policy orders_owner_select on orders for select using (auth.uid() = user_id);
create policy order_items_owner_select on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy notifications_owner_select on notifications for select using (auth.uid() = user_id);
create policy notifications_owner_update on notifications for update using (auth.uid() = user_id);

-- Public content
create policy species_readable            on species               for select using (true);
create policy animals_readable            on animals               for select using (true);
create policy journey_points_readable     on journey_points        for select using (true);
create policy journey_milestones_readable on journey_milestones    for select using (true);
create policy data_sources_readable       on data_sources          for select using (true);  -- attribution must be visible
create policy partners_readable           on conservation_partners for select using (true);
create policy products_readable           on products              for select using (active = true);

-- ========== 0002_functions.sql ==========
-- ============================================================================
-- Wanderwild — 0002_functions.sql
-- Core server-side logic that clients must NOT do directly.
--   * claim_animal()  — validate code, weighted-random assign, reveal
--   * get_journey()   — downsampled track + milestones for the map
-- ============================================================================

-- ---------------------------------------------------------------------------
-- claim_animal(p_code)
--   The heart of the "scan → reveal" flow.
--   Runs as SECURITY DEFINER so it can read claim_codes and write adoptions,
--   which RLS otherwise denies to clients. Only 'authenticated' may execute.
--
--   Assignment: Efraimidis–Spirakis weighted random sampling —
--     key = random() ^ (1 / assign_weight), pick the largest key.
--   Legendary animals carry a low assign_weight, so they surface rarely.
--   Animals are shared (not consumed), so there is no inventory depletion;
--   we only exclude animals the caller already owns to respect the
--   one-of-each-per-collector rule.
-- ---------------------------------------------------------------------------
create or replace function claim_animal(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_code       claim_codes%rowtype;
  v_animal     animals%rowtype;
  v_adoption_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Normalise and lock the code row so two concurrent claims can't race.
  select * into v_code
  from claim_codes
  where code = upper(regexp_replace(p_code, '[^a-zA-Z0-9]', '', 'g'))
    and status = 'unclaimed'
  for update;

  if not found then
    raise exception 'invalid or already-claimed code' using errcode = 'P0002';
  end if;

  -- Eligible pool: matches the code's species/category constraint,
  -- assignable, and not already owned by this user.
  select a.* into v_animal
  from animals a
  join species s on s.id = a.species_id
  where a.is_assignable = true
    and (
      (v_code.unlock_species_id is not null and a.species_id = v_code.unlock_species_id)
      or (v_code.unlock_category is not null and s.category = v_code.unlock_category)
      or (v_code.unlock_species_id is null and v_code.unlock_category is null)
    )
    and not exists (
      select 1 from adoptions ad
      where ad.user_id = v_uid and ad.animal_id = a.id
    )
  order by power(random(), (1.0 / a.assign_weight)::double precision) desc
  limit 1;

  if not found then
    raise exception 'no assignable animal available for this code' using errcode = 'P0002';
  end if;

  insert into adoptions (user_id, animal_id, claim_code_id, source, rarity_revealed)
  values (v_uid, v_animal.id, v_code.id,
          case when v_code.product_id is null then 'digital'::adoption_source
               else 'product'::adoption_source end,
          v_animal.rarity)
  returning id into v_adoption_id;

  update claim_codes
  set status = 'claimed', claimed_at = now(), claimed_by_adoption_id = v_adoption_id
  where id = v_code.id;

  return json_build_object(
    'adoption_id', v_adoption_id,
    'animal', json_build_object(
      'id',           v_animal.id,
      'name',         v_animal.name,
      'rarity',       v_animal.rarity,
      'species_id',   v_animal.species_id,
      'total_km',     v_animal.total_km,
      'total_days',   v_animal.total_days,
      'tagged_place', v_animal.tagged_place,
      'hero_image',   v_animal.hero_image
    )
  );
end;
$$;

revoke all on function claim_animal(text) from public;
grant execute on function claim_animal(text) to authenticated;

-- ---------------------------------------------------------------------------
-- get_journey(p_animal_id, p_max_points)
--   Returns a downsampled polyline + milestones for the journey map, so the
--   client never has to pull thousands of raw points. Downsampling here is a
--   simple every-Nth stride; swap for ST_SimplifyVW/Douglas–Peucker on the
--   assembled linestring when tracks get dense.
-- ---------------------------------------------------------------------------
create or replace function get_journey(p_animal_id uuid, p_max_points int default 500)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total int;
  v_stride int;
  v_points json;
  v_milestones json;
begin
  select count(*) into v_total from journey_points where animal_id = p_animal_id;
  v_stride := greatest(1, ceil(v_total::numeric / greatest(1, p_max_points))::int);

  select json_agg(
           json_build_object(
             't',   extract(epoch from ts) * 1000,
             'lat', round(st_y(geo::geometry)::numeric, 5),
             'lng', round(st_x(geo::geometry)::numeric, 5),
             'km',  round(cumulative_km::numeric, 1)
           ) order by ts
         )
  into v_points
  from (
    select ts, geo, cumulative_km, row_number() over (order by ts) as rn
    from journey_points
    where animal_id = p_animal_id
  ) q
  where (rn - 1) % v_stride = 0;

  select json_agg(
           json_build_object(
             'day',         day_number,
             't',           extract(epoch from ts) * 1000,
             'title',       title,
             'description', description,
             'place',       place_label,
             'km',          cumulative_km
           ) order by day_number
         )
  into v_milestones
  from journey_milestones
  where animal_id = p_animal_id;

  return json_build_object(
    'animal_id',  p_animal_id,
    'total_raw',  v_total,
    'stride',     v_stride,
    'points',     coalesce(v_points, '[]'::json),
    'milestones', coalesce(v_milestones, '[]'::json)
  );
end;
$$;

grant execute on function get_journey(uuid, int) to anon, authenticated;

-- ========== seed.sql ==========
-- ============================================================================
-- Wanderwild — seed.sql
-- Minimal but functional data so the scan → reveal → journey flow works end to
-- end. Fixed UUIDs so foreign keys wire up in a single file.
-- Two species, three animals, two conservation-friendly products, sample codes.
-- Replace placeholder images and verify each data_source license before launch.
-- ============================================================================

-- Data source (license drives whether attribution must render — see §7)
insert into data_sources (id, provider, study_id, study_url, license, attribution_text, delay_days) values
  ('0d5a0001-0000-4000-8000-000000000001', 'movebank', 'PLACEHOLDER-loggerhead',
   'https://www.movebank.org/', 'cc0',
   'Tracking data: public-domain (CC0) Movebank study — verify exact study before launch.', 0);

-- Species -------------------------------------------------------------------
insert into species (id, common_name, scientific_name, category, iucn_status, habitat, diet, range_description, threats, fun_facts) values
  ('11111111-1111-4111-8111-111111111111', 'Loggerhead sea turtle', 'Caretta caretta', 'sea', 'VU',
   'Warm coastal bays & open ocean across the Atlantic, Pacific & Mediterranean',
   'Crabs, conchs & jellyfish — powerful jaws crush hard shells',
   'Nests on beaches in 60+ countries',
   '[{"name":"Fishing bycatch","severity":85},{"name":"Plastic pollution","severity":62},{"name":"Warming nesting beaches","severity":48}]'::jsonb,
   '["Can hold her breath for over 4 hours while resting.","Uses Earth''s magnetic field like a built-in compass."]'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'Gray wolf', 'Canis lupus', 'land', 'LC',
   'Forests, tundra and grasslands across the northern hemisphere',
   'Ungulates — deer, elk, moose — hunted cooperatively in packs',
   'Holarctic: North America, Europe and Asia',
   '[{"name":"Habitat loss","severity":70},{"name":"Human conflict","severity":66},{"name":"Illegal hunting","severity":40}]'::jsonb,
   '["A pack can travel 50+ km in a single day.","Wolves have a distinct howl that identifies them individually."]'::jsonb);

-- Animals -------------------------------------------------------------------
-- assign_weight: common high, rare medium, legendary low (rarely handed out).
insert into animals (id, species_id, name, rarity, assign_weight, tagged_geo, tagged_place, tagged_on, tracker_type, total_km, total_days, last_known_geo, last_known_at, data_source_id) values
  ('a0000001-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'Lola', 'legendary', 2, ST_SetSRID(ST_MakePoint(-22.9, 16.1),4326)::geography,
   'Boa Vista, Cabo Verde', '2025-02-01', 'Satellite · Argos PTT',
   8412, 412, ST_SetSRID(ST_MakePoint(-64.5, 18.3),4326)::geography, '2025-12-15T10:00:00Z',
   '0d5a0001-0000-4000-8000-000000000001'),
  ('a0000002-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'Kai', 'common', 100, ST_SetSRID(ST_MakePoint(-80.1, 26.7),4326)::geography,
   'Juno Beach, Florida', '2025-04-10', 'Satellite · Argos PTT',
   3120, 190, ST_SetSRID(ST_MakePoint(-74.0, 31.2),4326)::geography, '2025-10-20T10:00:00Z',
   '0d5a0001-0000-4000-8000-000000000001'),
  ('a0000003-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222',
   'Luna', 'rare', 20, ST_SetSRID(ST_MakePoint(-110.7, 44.6),4326)::geography,
   'Yellowstone, Wyoming', '2025-03-05', 'GPS collar',
   1840, 250, ST_SetSRID(ST_MakePoint(-111.4, 45.1),4326)::geography, '2025-11-10T10:00:00Z',
   null);

-- Lola's journey points (Cabo Verde → Caribbean) --------------------------
insert into journey_points (animal_id, ts, geo, cumulative_km) values
  ('a0000001-0000-4000-8000-000000000001', '2025-02-01T09:00:00Z', ST_SetSRID(ST_MakePoint(-22.9, 16.1),4326)::geography, 0),
  ('a0000001-0000-4000-8000-000000000001', '2025-03-15T09:00:00Z', ST_SetSRID(ST_MakePoint(-30.0, 16.8),4326)::geography, 780),
  ('a0000001-0000-4000-8000-000000000001', '2025-05-01T09:00:00Z', ST_SetSRID(ST_MakePoint(-38.0, 17.5),4326)::geography, 1650),
  ('a0000001-0000-4000-8000-000000000001', '2025-06-15T09:00:00Z', ST_SetSRID(ST_MakePoint(-45.0, 18.0),4326)::geography, 2600),
  ('a0000001-0000-4000-8000-000000000001', '2025-08-01T09:00:00Z', ST_SetSRID(ST_MakePoint(-52.0, 18.4),4326)::geography, 3980),
  ('a0000001-0000-4000-8000-000000000001', '2025-09-15T09:00:00Z', ST_SetSRID(ST_MakePoint(-58.0, 18.6),4326)::geography, 5200),
  ('a0000001-0000-4000-8000-000000000001', '2025-11-01T09:00:00Z', ST_SetSRID(ST_MakePoint(-62.0, 18.7),4326)::geography, 6800),
  ('a0000001-0000-4000-8000-000000000001', '2025-12-15T09:00:00Z', ST_SetSRID(ST_MakePoint(-64.5, 18.3),4326)::geography, 8412);

insert into journey_milestones (animal_id, day_number, ts, title, description, place_label, cumulative_km) values
  ('a0000001-0000-4000-8000-000000000001', 1,   '2025-02-01T09:00:00Z', 'Tagged on Boa Vista beach', 'Fitted with a satellite tag and released.', 'Cabo Verde', 0),
  ('a0000001-0000-4000-8000-000000000001', 118, '2025-06-15T09:00:00Z', 'Crossed the Mid-Atlantic Ridge', 'Reached open ocean, halfway across the Atlantic.', 'Open ocean', 3980),
  ('a0000001-0000-4000-8000-000000000001', 287, '2025-12-15T09:00:00Z', 'Reached the Caribbean shelf', '78 dives logged along the way.', 'Near Anegada', 8412);

-- Conservation partner ------------------------------------------------------
insert into conservation_partners (id, name, region, description, url, species_ids) values
  ('c0000001-0000-4000-8000-000000000001', 'Cabo Verde Nest Patrol', 'Cabo Verde',
   'Beach patrols protecting loggerhead nests where Lola was tagged.', 'https://example.org',
   '["11111111-1111-4111-8111-111111111111"]'::jsonb);

-- Products (sold on the WEB via Stripe; app is a free unlock) ---------------
insert into products (id, type, title, unlock_species_id, unlock_category, price_cents, currency, variants, description, conservation_cents, active) values
  ('b0000001-0000-4000-8000-000000000001', 'bracelet', 'Sea Turtle Journey Bracelet',
   '11111111-1111-4111-8111-111111111111', null, 2900, 'EUR',
   '["Reef","Sand","Kelp","Coral","Deep","Shell"]'::jsonb,
   'Woven cord with a recycled-ocean-plastic clasp. Unlocks one surprise tracked sea turtle.', 500, true),
  ('b0000002-0000-4000-8000-000000000002', 'bracelet', 'Gray Wolf Journey Bracelet',
   '22222222-2222-4222-8222-222222222222', null, 2900, 'EUR',
   '["Pine","Slate","Dusk","Ash","Ember","Bone"]'::jsonb,
   'Woven cord bracelet. Unlocks one surprise tracked wolf.', 500, true),
  ('b0000003-0000-4000-8000-000000000003', 'digital', 'Digital Adoption',
   null, null, 1000, 'EUR', '[]'::jsonb,
   'No product — instant surprise animal, all proceeds to conservation. (Sold on web only.)', 1000, true);

-- Claim codes (generic until scanned; species-constrained by the product) ---
insert into claim_codes (code, status, unlock_species_id, unlock_category, product_id) values
  ('WNDR8K4T', 'unclaimed', '11111111-1111-4111-8111-111111111111', null, 'b0000001-0000-4000-8000-000000000001'),
  ('SEATRTL2', 'unclaimed', '11111111-1111-4111-8111-111111111111', null, 'b0000001-0000-4000-8000-000000000001'),
  ('WLFPCK01', 'unclaimed', '22222222-2222-4222-8222-222222222222', null, 'b0000002-0000-4000-8000-000000000002'),
  ('FREEWILD', 'unclaimed', null, null, 'b0000003-0000-4000-8000-000000000003');  -- fully random pool

-- Hero photos (verified free-to-use Unsplash images) ------------------------
update species set hero_image = 'https://images.unsplash.com/photo-1615708639617-342a7f590131?auto=format&fit=crop&w=1200&q=80'
  where id = '11111111-1111-4111-8111-111111111111';

update species set hero_image = 'https://images.unsplash.com/photo-1510853675132-58241c941e4f?auto=format&fit=crop&w=1200&q=80'
  where id = '22222222-2222-4222-8222-222222222222';

update animals set hero_image = 'https://images.unsplash.com/photo-1562255618-d79c47bdcfff?auto=format&fit=crop&w=1200&q=80'
  where id = 'a0000001-0000-4000-8000-000000000001';

update animals set hero_image = 'https://images.unsplash.com/photo-1743613329280-94fc9b754944?auto=format&fit=crop&w=1200&q=80'
  where id = 'a0000002-0000-4000-8000-000000000002';

update animals set hero_image = 'https://images.unsplash.com/photo-1425141750113-187b6a13e28c?auto=format&fit=crop&w=1200&q=80'
  where id = 'a0000003-0000-4000-8000-000000000003';

-- Kai's journey points (Juno Beach, Florida → open Atlantic) --------------
insert into journey_points (animal_id, ts, geo, cumulative_km) values
  ('a0000002-0000-4000-8000-000000000002', '2025-04-10T09:00:00Z', ST_SetSRID(ST_MakePoint(-80.1, 26.7),4326)::geography, 0),
  ('a0000002-0000-4000-8000-000000000002', '2025-04-28T09:00:00Z', ST_SetSRID(ST_MakePoint(-79.5, 28.0),4326)::geography, 220),
  ('a0000002-0000-4000-8000-000000000002', '2025-05-20T09:00:00Z', ST_SetSRID(ST_MakePoint(-78.5, 29.3),4326)::geography, 560),
  ('a0000002-0000-4000-8000-000000000002', '2025-06-15T09:00:00Z', ST_SetSRID(ST_MakePoint(-77.0, 29.9),4326)::geography, 980),
  ('a0000002-0000-4000-8000-000000000002', '2025-07-10T09:00:00Z', ST_SetSRID(ST_MakePoint(-76.0, 30.2),4326)::geography, 1450),
  ('a0000002-0000-4000-8000-000000000002', '2025-08-05T09:00:00Z', ST_SetSRID(ST_MakePoint(-75.5, 30.6),4326)::geography, 1950),
  ('a0000002-0000-4000-8000-000000000002', '2025-09-10T09:00:00Z', ST_SetSRID(ST_MakePoint(-74.8, 30.9),4326)::geography, 2600),
  ('a0000002-0000-4000-8000-000000000002', '2025-10-20T09:00:00Z', ST_SetSRID(ST_MakePoint(-74.0, 31.2),4326)::geography, 3120);

insert into journey_milestones (animal_id, day_number, ts, title, description, place_label, cumulative_km) values
  ('a0000002-0000-4000-8000-000000000002', 0,   '2025-04-10T09:00:00Z', 'Tagged at Juno Beach', 'Fitted with a satellite tag and released into the surf.', 'Juno Beach, Florida', 0),
  ('a0000002-0000-4000-8000-000000000002', 93,  '2025-07-10T09:00:00Z', 'Crossed into the open Atlantic', 'Left the continental shelf behind, riding the Gulf Stream north-east.', 'Open Atlantic', 1450),
  ('a0000002-0000-4000-8000-000000000002', 190, '2025-10-20T09:00:00Z', 'Last signal received east of the Carolinas', 'Tag battery fading, but 3,120 km logged since release.', 'Open Atlantic, east of the Carolinas', 3120);

-- Luna's journey points (Greater Yellowstone wandering loop) --------------
insert into journey_points (animal_id, ts, geo, cumulative_km) values
  ('a0000003-0000-4000-8000-000000000003', '2025-03-05T09:00:00Z', ST_SetSRID(ST_MakePoint(-110.7, 44.6),4326)::geography, 0),
  ('a0000003-0000-4000-8000-000000000003', '2025-03-28T09:00:00Z', ST_SetSRID(ST_MakePoint(-110.9, 44.8),4326)::geography, 180),
  ('a0000003-0000-4000-8000-000000000003', '2025-04-25T09:00:00Z', ST_SetSRID(ST_MakePoint(-111.2, 44.5),4326)::geography, 420),
  ('a0000003-0000-4000-8000-000000000003', '2025-05-30T09:00:00Z', ST_SetSRID(ST_MakePoint(-110.5, 44.9),4326)::geography, 700),
  ('a0000003-0000-4000-8000-000000000003', '2025-07-05T09:00:00Z', ST_SetSRID(ST_MakePoint(-111.0, 45.2),4326)::geography, 1020),
  ('a0000003-0000-4000-8000-000000000003', '2025-08-10T09:00:00Z', ST_SetSRID(ST_MakePoint(-111.6, 44.9),4326)::geography, 1320),
  ('a0000003-0000-4000-8000-000000000003', '2025-09-20T09:00:00Z', ST_SetSRID(ST_MakePoint(-111.1, 45.3),4326)::geography, 1600),
  ('a0000003-0000-4000-8000-000000000003', '2025-11-10T09:00:00Z', ST_SetSRID(ST_MakePoint(-111.4, 45.1),4326)::geography, 1840);

insert into journey_milestones (animal_id, day_number, ts, title, description, place_label, cumulative_km) values
  ('a0000003-0000-4000-8000-000000000003', 0,   '2025-03-05T09:00:00Z', 'Collared near Lamar Valley', 'Fitted with a GPS tracking collar as part of the pack monitoring program.', 'Yellowstone, Wyoming', 0),
  ('a0000003-0000-4000-8000-000000000003', 122, '2025-07-05T09:00:00Z', 'Crossed the Yellowstone River valley', 'Pushed north into fresh hunting grounds with the rest of the pack.', 'Yellowstone River valley', 1020),
  ('a0000003-0000-4000-8000-000000000003', 250, '2025-11-10T09:00:00Z', 'Settled into a new denning area', 'Signals suggest the pack has begun scouting a den site for winter.', 'Northern range, Yellowstone ecosystem', 1840);

-- Product photos (verified free-to-use Unsplash images) ---------------------
update products set images = '["https://images.unsplash.com/photo-1615708639617-342a7f590131?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000001-0000-4000-8000-000000000001';

update products set images = '["https://images.unsplash.com/photo-1510853675132-58241c941e4f?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000002-0000-4000-8000-000000000002';

update products set images = '["https://images.unsplash.com/photo-1515335648329-2c4104f5f758?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000003-0000-4000-8000-000000000003';

-- ========== 0003_globe.sql (get_my_globe_points) ==========
-- ============================================================================
-- Wanderwild — 0003_globe.sql
-- get_my_globe_points(): the caller's unlocked animals as plottable points for
-- the home globe. Exposes last-known + tagged lat/lng (the geography columns are
-- never sent raw to clients). SECURITY DEFINER, scoped to auth.uid().
-- ============================================================================
create or replace function get_my_globe_points()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object(
    'animal_id', a.id,
    'name',      a.name,
    'rarity',    a.rarity,
    'category',  s.category,
    'hero_image', a.hero_image,
    'lat',       round(st_y(a.last_known_geo::geometry)::numeric, 5),
    'lng',       round(st_x(a.last_known_geo::geometry)::numeric, 5),
    'from_lat',  round(st_y(a.tagged_geo::geometry)::numeric, 5),
    'from_lng',  round(st_x(a.tagged_geo::geometry)::numeric, 5)
  ) order by ad.adopted_at desc), '[]'::json)
  from adoptions ad
  join animals a on a.id = ad.animal_id
  join species s on s.id = a.species_id
  where ad.user_id = auth.uid();
$$;

revoke all on function get_my_globe_points() from public;
grant execute on function get_my_globe_points() to authenticated;

-- ========== 0004_checkout.sql (orders delta) ==========
-- ============================================================================
-- Wanderwild — 0004_checkout.sql
-- Delta on top of 0001's orders/order_items for the in-app checkout flow.
-- (Base tables, enums, and owner-select RLS already exist in 0001.)
--
-- Decisions locked: wait-and-scan reveal (codes ship unclaimed; the payment
-- callback never auto-claims), processor-agnostic (Paysera first, Stripe
-- swappable later via payment_provider). Writes to orders/order_items happen
-- ONLY via service-role Edge Functions; clients keep read-only access through
-- the existing owner-select policies.
-- ============================================================================

-- Provider-agnostic payment reference (0001 named it after Stripe; Paysera and
-- any future provider store their payment/request id in the same slot).
do $$ begin
  if exists (select from information_schema.columns
             where table_name = 'orders' and column_name = 'stripe_payment_intent') then
    alter table orders rename column stripe_payment_intent to payment_ref;
  end if;
end $$;

-- Buyer contact + payment metadata --------------------------------------------
alter table orders add column if not exists email text;
alter table orders add column if not exists currency text not null default 'EUR';
alter table orders add column if not exists payment_provider text not null default 'paysera';
alter table orders add column if not exists tracking_number text;
alter table orders add column if not exists updated_at timestamptz not null default now();

-- Callback idempotency: a provider payment reference maps to exactly one order.
-- Partial index so pending rows without a ref don't collide on null.
create unique index if not exists orders_payment_ref_uq
  on orders (payment_ref)
  where payment_ref is not null;

-- Keep updated_at honest on every change (callback status flips, fulfillment).
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_set_updated_at on orders;
create trigger orders_set_updated_at
  before update on orders
  for each row execute function set_updated_at();
