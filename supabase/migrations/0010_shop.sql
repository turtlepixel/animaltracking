-- ============================================================================
-- Wanderwild — 0010_shop.sql
-- Fields for the Fahlo-style shop: collections, banner cards, colour swatches
-- and a per-product FAQ.
-- ============================================================================

alter table products add column if not exists collection text not null default 'classic'
  check (collection in ('seasonal', 'classic', 'off_season'));
alter table products add column if not exists tagline text;
alter table products add column if not exists banner_image text;

-- Each swatch is {name, hex, image}. A swatch's `name` must match an entry in
-- `variants`, which stays the source of truth for checkout.
alter table products add column if not exists swatches jsonb not null default '[]'::jsonb;

-- [{q, a}]; empty means the app shows its default FAQ.
alter table products add column if not exists faq jsonb not null default '[]'::jsonb;
