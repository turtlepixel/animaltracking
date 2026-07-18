-- Run in Supabase SQL Editor to add product photos.

update products set images = '["https://images.unsplash.com/photo-1615708639617-342a7f590131?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000001-0000-4000-8000-000000000001';

update products set images = '["https://images.unsplash.com/photo-1510853675132-58241c941e4f?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000002-0000-4000-8000-000000000002';

update products set images = '["https://images.unsplash.com/photo-1515335648329-2c4104f5f758?auto=format&fit=crop&w=1200&q=80"]'::jsonb
  where id = 'b0000003-0000-4000-8000-000000000003';
