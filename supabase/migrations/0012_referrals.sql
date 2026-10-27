-- ============================================================================
-- Wanderwild — 0012_referrals.sql
-- Invite-friends programme: invite 5 friends to unlock a free VIP Bracelet.
--
-- Rules (enforced here and in the claim-referral-reward Edge Function):
--   * A friend counts ("qualifies") once they claim an animal from a purchased
--     keepsake (adoptions.source = 'product'). Guest accounts are free to make,
--     so counting sign-ups would be trivial to game.
--   * Only a caller with no adoptions yet can redeem an invite code, once, and
--     never their own.
--   * One reward per user, delivered as a EUR 0 order through the normal order
--     + code-allocation path. The VIP product is reward_only: priceCart refuses
--     it, so it can never be bought.
-- ============================================================================

alter table profiles add column if not exists referral_code text unique;

create table if not exists referrals (
  referee_id  uuid primary key references profiles(id) on delete cascade,
  referrer_id uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (referee_id <> referrer_id)
);
create index if not exists referrals_referrer_idx on referrals (referrer_id);
alter table referrals enable row level security;   -- no policies: RPC access only

create table if not exists referral_rewards (
  user_id    uuid primary key references profiles(id) on delete cascade,
  order_id   uuid references orders(id),
  claimed_at timestamptz not null default now()
);
alter table referral_rewards enable row level security;
drop policy if exists referral_rewards_owner_select on referral_rewards;
create policy referral_rewards_owner_select on referral_rewards for select using (auth.uid() = user_id);

-- Reward-only products (any animal: no species or category needed).
alter table products add column if not exists reward_only boolean not null default false;
alter table products drop constraint if exists products_unlock_chk;
alter table products add constraint products_unlock_chk
  check (unlock_species_id is not null or unlock_category is not null or type = 'digital' or reward_only);

insert into products (id, type, title, price_cents, currency, variants, description, images, conservation_cents, active, reward_only)
values (
  'b0000004-0000-4000-8000-000000000004', 'bracelet', 'The VIP Bracelet', 0, 'EUR', '[]'::jsonb,
  'A thank-you for inviting five friends to Wanderwild. It unlocks a surprise animal from any habitat.',
  coalesce((select images from products where id = 'b0000001-0000-4000-8000-000000000001'), '[]'::jsonb),
  0, true, true
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- qualified_referrals(p_uid): friends of p_uid who claimed a purchased keepsake.
-- Service role only (the reward function); get_my_referrals calls it as owner.
-- ---------------------------------------------------------------------------
create or replace function qualified_referrals(p_uid uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from referrals r
  where r.referrer_id = p_uid
    and exists (select 1 from adoptions a where a.user_id = r.referee_id and a.source = 'product');
$$;

revoke all on function qualified_referrals(uuid) from public, anon, authenticated;
grant execute on function qualified_referrals(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- get_my_referrals(): the caller's invite code (made on first call), progress
-- and reward state.
-- ---------------------------------------------------------------------------
create or replace function get_my_referrals()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_code     text;
  v_alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';  -- no I, L, O, 0, 1
  v_try      int := 0;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select referral_code into v_code from profiles where id = v_uid;
  while v_code is null loop
    v_try := v_try + 1;
    if v_try > 10 then
      raise exception 'could not allocate an invite code';
    end if;
    begin
      update profiles
        set referral_code = (
          select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1), '')
          from generate_series(1, 8)
        )
        where id = v_uid and referral_code is null;
      select referral_code into v_code from profiles where id = v_uid;
    exception when unique_violation then
      v_code := null;  -- collided with someone else's code; try another
    end;
  end loop;

  return json_build_object(
    'code',      v_code,
    'invited',   (select count(*) from referrals where referrer_id = v_uid),
    'qualified', qualified_referrals(v_uid),
    'goal',      5,
    'reward',    (select json_build_object('claimed_at', claimed_at, 'order_id', order_id)
                  from referral_rewards where user_id = v_uid),
    'reward_product', (select json_build_object('id', id, 'title', title, 'image', images->>0)
                       from products where reward_only and active order by created_at limit 1)
  );
end;
$$;

revoke all on function get_my_referrals() from public, anon;
grant execute on function get_my_referrals() to authenticated;

-- ---------------------------------------------------------------------------
-- redeem_invite(p_code): the caller joins via a friend's invite code.
-- ---------------------------------------------------------------------------
create or replace function redeem_invite(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_referrer uuid;
  v_name     text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select id, display_name into v_referrer, v_name
  from profiles
  where referral_code = upper(regexp_replace(p_code, '[^a-zA-Z0-9]', '', 'g'));

  if v_referrer is null then
    raise exception 'invalid invite code' using errcode = 'P0002';
  end if;
  if v_referrer = v_uid then
    raise exception 'you can''t use your own invite code';
  end if;
  if exists (select 1 from referrals where referee_id = v_uid) then
    raise exception 'you''ve already used an invite code';
  end if;
  if exists (select 1 from adoptions where user_id = v_uid) then
    raise exception 'invite codes are for new explorers';
  end if;

  insert into referrals (referee_id, referrer_id) values (v_uid, v_referrer);
  return json_build_object('referrer_name', nullif(trim(v_name), ''));
end;
$$;

revoke all on function redeem_invite(text) from public, anon;
grant execute on function redeem_invite(text) to authenticated;
