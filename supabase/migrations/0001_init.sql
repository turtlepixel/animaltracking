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
