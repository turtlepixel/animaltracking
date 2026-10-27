-- ============================================================================
-- Wanderwild — 0007_lock_adoption_updates.sql
-- Security fix: clients could rewrite their own adoption rows.
--
-- 0001's adoptions_owner_update policy lets an owner UPDATE their own rows so
-- they can edit the dedication, but RLS policies are row-level only. With
-- Supabase's default table privileges, `authenticated` could therefore also
-- set animal_id / rarity_revealed / claim_code_id — e.g. swap a common reveal
-- for a legendary animal, bypassing claim_animal()'s weighted assignment.
--
-- Fix: privileges are column-level. Clients may update `dedication` only.
-- Inserts and deletes are already denied (no RLS policy), and every other
-- write goes through SECURITY DEFINER functions, which are unaffected.
-- ============================================================================

revoke update on table adoptions from anon, authenticated;
grant  update (dedication) on table adoptions to authenticated;

-- Belt and braces: anon never needs to touch adoptions directly.
revoke insert, delete on table adoptions from anon, authenticated;
