-- ============================================================================
-- Wanderwild — 0009_biomes.sql
-- Group species into the four Impact biomes (Ocean, Savanna, Forest, Skies).
-- A species with a null biome is left out of Impact progress.
-- ============================================================================

alter table species add column if not exists biome text
  check (biome in ('ocean', 'savanna', 'forest', 'skies'));

update species set biome = 'ocean'
  where id in ('11111111-1111-4111-8111-111111111111',   -- loggerhead turtle
               '33333333-3333-4333-8333-333333333333');  -- humpback whale

update species set biome = 'savanna'
  where id in ('33333333-3333-4333-8333-333333333332',   -- African elephant
               '33333333-3333-4333-8333-333333333331');  -- Galápagos tortoise

update species set biome = 'forest'
  where id = '22222222-2222-4222-8222-222222222222';     -- gray wolf

update species set biome = 'skies' where category = 'air';
