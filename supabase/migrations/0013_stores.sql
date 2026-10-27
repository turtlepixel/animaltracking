-- ============================================================================
-- Wanderwild — 0013_stores.sql
-- Retailers that stock Wanderwild keepsakes, for the in-app store locator.
-- Ships empty: add real stores with tools/content/import-stores.mjs.
-- ============================================================================

create table if not exists stores (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  address    text,
  city       text not null,
  country    text not null,
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  url        text,
  phone      text,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (name, city)
);

alter table stores enable row level security;
drop policy if exists stores_readable on stores;
create policy stores_readable on stores for select using (active = true);
