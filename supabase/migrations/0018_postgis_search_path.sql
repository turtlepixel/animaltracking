-- ============================================================================
-- Wanderling — 0018_postgis_search_path.sql
-- Prepares for moving PostGIS out of `public`. While it is there, Supabase's
-- Security Advisor reports "RLS Disabled in Public" on its spatial_ref_sys
-- table, which anyone with the app's public key can edit. That table belongs to
-- supabase_admin, so we can neither enable RLS on it nor revoke the access:
-- Supabase Support has to move the extension to the `extensions` schema.
--
-- These two functions look for PostGIS in `public` only, so the globe and every
-- journey would break the moment it moves. They now look in both places.
-- Works the same before and after the move. Safe to re-run.
-- ============================================================================

alter function public.get_journey(uuid, integer) set search_path = public, extensions;
alter function public.get_my_globe_points() set search_path = public, extensions;
