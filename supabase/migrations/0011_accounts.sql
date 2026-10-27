-- ============================================================================
-- Wanderwild — 0011_accounts.sql
-- Email sign-in + account deletion support.
--   * Keep profiles.email in step with auth.users.email. handle_new_user (0001)
--     only runs on insert, so a guest who later links an email would otherwise
--     keep a null profile email.
-- ============================================================================

create or replace function handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function handle_user_email_change();

-- ---------------------------------------------------------------------------
-- prepare_account_deletion(p_uid)
--   Called by the delete-account Edge Function (service role) right before
--   auth.admin.deleteUser. Two references would otherwise block the cascade
--   from auth.users -> profiles -> adoptions:
--     * claim_codes.claimed_by_adoption_id -> detach (codes stay 'claimed',
--       so a used keepsake code can't be claimed again)
--     * orders.user_id -> null (order records are kept for accounting)
-- ---------------------------------------------------------------------------
create or replace function prepare_account_deletion(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update claim_codes set claimed_by_adoption_id = null
    where claimed_by_adoption_id in (select id from adoptions where user_id = p_uid);
  update orders set user_id = null where user_id = p_uid;
end;
$$;

revoke all on function prepare_account_deletion(uuid) from public, anon, authenticated;
grant execute on function prepare_account_deletion(uuid) to service_role;
