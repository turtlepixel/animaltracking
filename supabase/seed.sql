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

-- Product photos (verified free-to-use Unsplash images) ---------------------
update products set images = '["https://images.unsplash.com/photo-1615708639617-342a7f590131?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000001-0000-4000-8000-000000000001';

update products set images = '["https://images.unsplash.com/photo-1510853675132-58241c941e4f?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000002-0000-4000-8000-000000000002';

update products set images = '["https://images.unsplash.com/photo-1515335648329-2c4104f5f758?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000003-0000-4000-8000-000000000003';
