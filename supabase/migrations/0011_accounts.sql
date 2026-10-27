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
