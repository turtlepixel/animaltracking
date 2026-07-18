-- Run in Supabase SQL Editor to add journey tracks for Kai and Luna.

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
