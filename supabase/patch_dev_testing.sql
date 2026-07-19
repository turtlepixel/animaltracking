-- ============================================================================
-- Wanderwild — patch_dev_testing.sql   ⚠️ DEV / TESTING ONLY
-- Two helper RPCs so you can test the reveal loop without burning claim codes:
--   dev_reveal_random() — grant yourself a random animal you don't own yet,
--                         no code consumed.
--   dev_reset_me()      — wipe YOUR OWN collection and un-claim the codes you
--                         claimed, so codes work again.
-- Both are scoped to auth.uid() — a caller can only affect their own account.
--
-- ⚠️ REMOVE (or lock down) BEFORE LAUNCH — see drop statements at the bottom.
-- Run this in the Supabase SQL editor.
-- ============================================================================

-- Grant the caller a random assignable animal they don't already own.
-- Mirrors claim_animal()'s weighted pick, but takes no code and consumes none.
create or replace function dev_reveal_random()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_animal     animals%rowtype;
  v_adoption_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select a.* into v_animal
  from animals a
  where a.is_assignable = true
    and not exists (
      select 1 from adoptions ad where ad.user_id = v_uid and ad.animal_id = a.id
    )
  order by power(random(), (1.0 / a.assign_weight)::double precision) desc
  limit 1;

  if not found then
    raise exception 'you already own every animal — run dev_reset_me() first' using errcode = 'P0002';
  end if;

  insert into adoptions (user_id, animal_id, claim_code_id, source, rarity_revealed)
  values (v_uid, v_animal.id, null, 'digital'::adoption_source, v_animal.rarity)
  returning id into v_adoption_id;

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

-- Wipe the caller's collection and un-claim the codes they claimed, so the same
-- test codes can be scanned again. Only touches this user's own rows.
create or replace function dev_reset_me()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_codes    int;
  v_animals  int;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Un-claim any codes this user's adoptions claimed (null the FK first).
  update claim_codes
  set status = 'unclaimed', claimed_at = null, claimed_by_adoption_id = null
  where claimed_by_adoption_id in (select id from adoptions where user_id = v_uid);
  get diagnostics v_codes = row_count;

  delete from adoptions where user_id = v_uid;
  get diagnostics v_animals = row_count;

  return json_build_object('animals_removed', v_animals, 'codes_reset', v_codes);
end;
$$;

grant execute on function dev_reveal_random() to anon, authenticated;
grant execute on function dev_reset_me() to anon, authenticated;

-- ⚠️ BEFORE LAUNCH, run these to remove the testing backdoors:
--   drop function if exists dev_reveal_random();
--   drop function if exists dev_reset_me();
