-- ============================================================================
-- Wanderwild — 0002_functions.sql
-- Core server-side logic that clients must NOT do directly.
--   * claim_animal()  — validate code, weighted-random assign, reveal
--   * get_journey()   — downsampled track + milestones for the map
-- ============================================================================

-- ---------------------------------------------------------------------------
-- claim_animal(p_code)
--   The heart of the "scan → reveal" flow.
--   Runs as SECURITY DEFINER so it can read claim_codes and write adoptions,
--   which RLS otherwise denies to clients. Only 'authenticated' may execute.
--
--   Assignment: Efraimidis–Spirakis weighted random sampling —
--     key = random() ^ (1 / assign_weight), pick the largest key.
--   Legendary animals carry a low assign_weight, so they surface rarely.
--   Animals are shared (not consumed), so there is no inventory depletion;
--   we only exclude animals the caller already owns to respect the
--   one-of-each-per-collector rule.
-- ---------------------------------------------------------------------------
create or replace function claim_animal(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_code       claim_codes%rowtype;
  v_animal     animals%rowtype;
  v_adoption_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Normalise and lock the code row so two concurrent claims can't race.
  select * into v_code
  from claim_codes
  where code = upper(regexp_replace(p_code, '[^a-zA-Z0-9]', '', 'g'))
    and status = 'unclaimed'
  for update;

  if not found then
    raise exception 'invalid or already-claimed code' using errcode = 'P0002';
  end if;

  -- Eligible pool: matches the code's species/category constraint,
  -- assignable, and not already owned by this user.
  select a.* into v_animal
  from animals a
  join species s on s.id = a.species_id
  where a.is_assignable = true
    and (
      (v_code.unlock_species_id is not null and a.species_id = v_code.unlock_species_id)
      or (v_code.unlock_category is not null and s.category = v_code.unlock_category)
      or (v_code.unlock_species_id is null and v_code.unlock_category is null)
    )
    and not exists (
      select 1 from adoptions ad
      where ad.user_id = v_uid and ad.animal_id = a.id
    )
  order by power(random(), (1.0 / a.assign_weight)::double precision) desc
  limit 1;

  if not found then
    raise exception 'no assignable animal available for this code' using errcode = 'P0002';
  end if;

  insert into adoptions (user_id, animal_id, claim_code_id, source, rarity_revealed)
  values (v_uid, v_animal.id, v_code.id,
          case when v_code.product_id is null then 'digital'::adoption_source
               else 'product'::adoption_source end,
          v_animal.rarity)
  returning id into v_adoption_id;

  update claim_codes
  set status = 'claimed', claimed_at = now(), claimed_by_adoption_id = v_adoption_id
  where id = v_code.id;

  return json_build_object(
    'adoption_id', v_adoption_id,
    'animal', json_build_object(
      'id',           v_animal.id,
      'name',         v_animal.name,
      'rarity',       v_animal.rarity,
      'species_id',   v_animal.species_id,
      'total_km',     v_animal.total_km,
      'total_days',   v_animal.total_days,
      'tagged_place', v_animal.tagged_place,
      'hero_image',   v_animal.hero_image
    )
  );
end;
$$;

revoke all on function claim_animal(text) from public;
grant execute on function claim_animal(text) to authenticated;

-- ---------------------------------------------------------------------------
-- get_journey(p_animal_id, p_max_points)
--   Returns a downsampled polyline + milestones for the journey map, so the
--   client never has to pull thousands of raw points. Downsampling here is a
--   simple every-Nth stride; swap for ST_SimplifyVW/Douglas–Peucker on the
--   assembled linestring when tracks get dense.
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
             'km',          cumulative_km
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
