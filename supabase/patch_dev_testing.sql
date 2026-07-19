-- ============================================================================
-- Wanderwild — patch_dev_testing.sql   ⚠️ DEV / TESTING ONLY
-- Adds dev_reset_me(): wipe YOUR OWN collection and un-claim the codes you
-- claimed, so the test codes can be scanned again. Scoped to auth.uid() — a
-- caller can only affect their own account.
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

grant execute on function dev_reset_me() to anon, authenticated;

-- Tell PostgREST to pick up the new function immediately (avoids a stale
-- "function not found in the schema cache" error on the first call).
notify pgrst, 'reload schema';
