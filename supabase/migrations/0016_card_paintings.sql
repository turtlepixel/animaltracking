-- 0016_card_paintings.sql
-- Painted art for the front of each species' trading card. Until it's set,
-- the app uses the species' painted shop banner, then the habitat scene.
-- Safe to re-run.
alter table species add column if not exists card_painting text;
