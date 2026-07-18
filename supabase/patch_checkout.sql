-- ============================================================================
-- Wanderwild — 0004_checkout.sql
-- Delta on top of 0001's orders/order_items for the in-app checkout flow.
-- (Base tables, enums, and owner-select RLS already exist in 0001.)
--
-- Decisions locked: wait-and-scan reveal (codes ship unclaimed; the payment
-- callback never auto-claims), processor-agnostic (Paysera first, Stripe
-- swappable later via payment_provider). Writes to orders/order_items happen
-- ONLY via service-role Edge Functions; clients keep read-only access through
-- the existing owner-select policies.
-- ============================================================================

-- Provider-agnostic payment reference (0001 named it after Stripe; Paysera and
-- any future provider store their payment/request id in the same slot).
do $$ begin
  if exists (select from information_schema.columns
             where table_name = 'orders' and column_name = 'stripe_payment_intent') then
    alter table orders rename column stripe_payment_intent to payment_ref;
  end if;
end $$;

-- Buyer contact + payment metadata --------------------------------------------
alter table orders add column if not exists email text;
alter table orders add column if not exists currency text not null default 'EUR';
alter table orders add column if not exists payment_provider text not null default 'paysera';
alter table orders add column if not exists tracking_number text;
alter table orders add column if not exists updated_at timestamptz not null default now();

-- Callback idempotency: a provider payment reference maps to exactly one order.
-- Partial index so pending rows without a ref don't collide on null.
create unique index if not exists orders_payment_ref_uq
  on orders (payment_ref)
  where payment_ref is not null;

-- Keep updated_at honest on every change (callback status flips, fulfillment).
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_set_updated_at on orders;
create trigger orders_set_updated_at
  before update on orders
  for each row execute function set_updated_at();
