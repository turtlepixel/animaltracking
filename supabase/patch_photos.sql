-- Run in Supabase SQL Editor to add real photos to existing seeded rows.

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
