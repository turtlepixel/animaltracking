-- ============================================================================
-- Wanderwild — patch_dev_testing.sql   ⚠️ DEV / TESTING ONLY
-- Adds dev_reset_me(): wipe YOUR OWN collection and un-claim the codes you
-- claimed, so the test codes can be scanned again. Scoped to auth.uid() — a
-- caller can only affect their own account — plus test codes left used by a
-- deleted account (only the fixed test-code list, never real codes).
--
-- (Revealing without typing is handled in-app: the "Reveal" test button scans
-- the real seeded codes for you, so it needs no database function.)
--
-- Apply with EITHER:
--   npx supabase db query --linked -f supabase/patch_dev_testing.sql
-- or paste this whole file into the Supabase dashboard SQL editor and Run.
--
-- ⚠️ REMOVE BEFORE LAUNCH:  drop function if exists dev_reset_me();
-- ============================================================================

create or replace function dev_reset_me()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_codes   int;
  v_animals int;
  v_orphans int;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Un-claim any codes this user's adoptions claimed (null the FK first).
  update claim_codes
  set status = 'unclaimed', claimed_at = null, claimed_by_adoption_id = null
  where claimed_by_adoption_id in (select id from adoptions where user_id = v_uid);
  get diagnostics v_codes = row_count;

  -- Deleting an account keeps its codes 'claimed' (by design: a used keepsake
  -- code stays used), so test codes spent by a deleted test account would be
  -- lost for good. Free those too, but only the known test codes, and only
  -- when no adoption owns them any more.
  update claim_codes
  set status = 'unclaimed', claimed_at = null
  where status = 'claimed'
    and claimed_by_adoption_id is null
    and code in ('TORTOISE1', 'ELEPHANT1', 'HUMPBACK1', 'OSPREY001', 'VULTURE01',
                 'TURTLE001', 'WOLF0001', 'SEACRIT01', 'LANDLUBBR', 'SKYHIGH01',
                 'WANDER001', 'WANDER002', 'WNDR8K4T', 'SEATRTL2', 'WLFPCK01', 'FREEWILD');
  get diagnostics v_orphans = row_count;
  v_codes := v_codes + v_orphans;

  delete from adoptions where user_id = v_uid;
  get diagnostics v_animals = row_count;

  return json_build_object('animals_removed', v_animals, 'codes_reset', v_codes);
end;
$$;

grant execute on function dev_reset_me() to anon, authenticated;

-- Tell PostgREST to pick up the new function immediately (avoids a stale
-- "function not found in the schema cache" error on the first call).
notify pgrst, 'reload schema';
