-- ============================================================================
-- Wanderwild — 0008_tracking_profile.sql
-- Data for the tracking screen (About + Updates tabs) and per-animal settings.
--   * animals.story, milestone media, partner logos
--   * adoptions.notify (the bell) — clients may update it, like dedication
--   * get_follower_rank()  — "You're follower #N of M"
--   * unfollow_animal()    — remove an animal from your collection
--   * get_journey / get_my_globe_points extended with the new fields
-- ============================================================================

alter table animals               add column if not exists story text;
alter table journey_milestones    add column if not exists image_url text;
alter table journey_milestones    add column if not exists credit text;
alter table conservation_partners add column if not exists logo_url text;
alter table adoptions             add column if not exists notify boolean not null default true;

-- 0007 limited client updates to `dedication`; the bell needs `notify` too.
grant update (dedication, notify) on table adoptions to authenticated;

-- ---------------------------------------------------------------------------
-- get_follower_rank(p_animal_id)
--   The caller's position among everyone following this animal, by adoption
--   time. rank is null when the caller doesn't follow it. SECURITY DEFINER so
--   it can count other people's adoptions without exposing them.
-- ---------------------------------------------------------------------------
create or replace function get_follower_rank(p_animal_id uuid)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with ranked as (
    select user_id, row_number() over (order by adopted_at, id) as rn
    from adoptions
    where animal_id = p_animal_id
  )
  select json_build_object(
    'rank',  (select rn from ranked where user_id = auth.uid()),
    'total', (select count(*) from ranked)
  );
$$;

revoke all on function get_follower_rank(uuid) from public;
grant execute on function get_follower_rank(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- unfollow_animal(p_adoption_id)
--   Deletes the caller's adoption. The claim code keeps status 'claimed' (it
--   can't be reused) but is detached first so the FK doesn't block the delete.
-- ---------------------------------------------------------------------------
create or replace function unfollow_animal(p_adoption_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from adoptions where id = p_adoption_id and user_id = auth.uid()) then
    raise exception 'not found' using errcode = 'P0002';
  end if;

  update claim_codes set claimed_by_adoption_id = null where claimed_by_adoption_id = p_adoption_id;
  delete from adoptions where id = p_adoption_id and user_id = auth.uid();
end;
$$;

revoke all on function unfollow_animal(uuid) from public;
grant execute on function unfollow_animal(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- get_journey — 0002 body; milestones now carry image_url + credit.
-- ---------------------------------------------------------------------------
create or replace function get_journey(p_animal_id uuid, p_max_points int default 500)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total int;
  v_stride int;
  v_points json;
  v_milestones json;
begin
  select count(*) into v_total from journey_points where animal_id = p_animal_id;
  v_stride := greatest(1, ceil(v_total::numeric / greatest(1, p_max_points))::int);

  select json_agg(
           json_build_object(
             't',   extract(epoch from ts) * 1000,
             'lat', round(st_y(geo::geometry)::numeric, 5),
             'lng', round(st_x(geo::geometry)::numeric, 5),
             'km',  round(cumulative_km::numeric, 1)
           ) order by ts
         )
  into v_points
  from (
    select ts, geo, cumulative_km, row_number() over (order by ts) as rn
    from journey_points
    where animal_id = p_animal_id
  ) q
  where (rn - 1) % v_stride = 0;

  select json_agg(
           json_build_object(
             'day',         day_number,
             't',           extract(epoch from ts) * 1000,
             'title',       title,
             'description', description,
             'place',       place_label,
             'km',          cumulative_km,
             'image_url',   image_url,
             'credit',      credit
           ) order by day_number
         )
  into v_milestones
  from journey_milestones
  where animal_id = p_animal_id;

  return json_build_object(
    'animal_id',  p_animal_id,
    'total_raw',  v_total,
    'stride',     v_stride,
    'points',     coalesce(v_points, '[]'::json),
    'milestones', coalesce(v_milestones, '[]'::json)
  );
end;
$$;

grant execute on function get_journey(uuid, int) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_my_globe_points — 0003 body plus species_id, status, last_known_at
-- (the Animals tab hides inactive animals and labels by species).
-- ---------------------------------------------------------------------------
create or replace function get_my_globe_points()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object(
    'animal_id',     a.id,
    'name',          a.name,
    'rarity',        a.rarity,
    'category',      s.category,
    'hero_image',    a.hero_image,
    'lat',           round(st_y(a.last_known_geo::geometry)::numeric, 5),
    'lng',           round(st_x(a.last_known_geo::geometry)::numeric, 5),
    'from_lat',      round(st_y(a.tagged_geo::geometry)::numeric, 5),
    'from_lng',      round(st_x(a.tagged_geo::geometry)::numeric, 5),
    'species_id',    a.species_id,
    'status',        a.status,
    'last_known_at', a.last_known_at
  ) order by ad.adopted_at desc), '[]'::json)
  from adoptions ad
  join animals a on a.id = ad.animal_id
  join species s on s.id = a.species_id
  where ad.user_id = auth.uid();
$$;

revoke all on function get_my_globe_points() from public;
grant execute on function get_my_globe_points() to authenticated;
