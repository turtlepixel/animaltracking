-- ============================================================================
-- Wanderwild — 0015_self_host_product_images.sql
-- Some products still pointed at hotlinked Unsplash URLs (seed.sql /
-- patch_shop_photos.sql), which don't load reliably in the app. Point them at
-- the species' own photo, which import-photos.mjs already self-hosts in the
-- animal-photos Storage bucket. Products whose species photo isn't self-hosted
-- yet are left alone (the app falls back to painted habitat art). Re-runnable.
-- ============================================================================

update products p
set images = jsonb_build_array(s.hero_image)
from species s
where s.id = p.unlock_species_id
  and s.hero_image like '%/storage/v1/object/public/animal-photos/%'
  and (p.images = '[]'::jsonb or p.images::text like '%unsplash.com%');
