-- ============================================================================
-- Wanderwild — 0003_globe.sql
-- get_my_globe_points(): the caller's unlocked animals as plottable points for
-- the home globe. Exposes last-known + tagged lat/lng (the geography columns are
-- never sent raw to clients). SECURITY DEFINER, scoped to auth.uid().
-- ============================================================================
create or replace function get_my_globe_points()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object(
    'animal_id', a.id,
    'name',      a.name,
    'rarity',    a.rarity,
    'category',  s.category,
    'hero_image', a.hero_image,
    'lat',       round(st_y(a.last_known_geo::geometry)::numeric, 5),
    'lng',       round(st_x(a.last_known_geo::geometry)::numeric, 5),
    'from_lat',  round(st_y(a.tagged_geo::geometry)::numeric, 5),
    'from_lng',  round(st_x(a.tagged_geo::geometry)::numeric, 5)
  ) order by ad.adopted_at desc), '[]'::json)
  from adoptions ad
  join animals a on a.id = ad.animal_id
  join species s on s.id = a.species_id
  where ad.user_id = auth.uid();
$$;

revoke all on function get_my_globe_points() from public;
grant execute on function get_my_globe_points() to authenticated;
