-- =========================================================================
-- CTECH CANTEEN — Production PostgreSQL Schema & Strict RLS (Supabase)
-- All tables are prefixed with `canteen_` so existing VR360 tables stay untouched.
-- Follows Supabase Postgres security best practices:
--   * ENABLE ROW LEVEL SECURITY on every exposed table
--   * Explicit TO anon / TO authenticated clauses (never deprecated auth.role())
--   * Ownership predicates + WITH CHECK on UPDATE
--   * UNIQUE normalized email & phone indexes to block duplicate accounts
--   * Users cannot self-promote role or alter wallet_balance
-- =========================================================================

-- 1. Profiles (linked 1:1 with auth.users)
create table if not exists public.canteen_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) >= 2),
  email text not null,
  phone text not null check (phone ~ '^0[0-9]{9}$'),
  student_code text default '',
  role text not null default 'customer' check (role in ('admin', 'staff', 'customer')),
  wallet_balance integer not null default 0 check (wallet_balance >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists canteen_profiles_email_uidx
  on public.canteen_profiles (lower(email));
create unique index if not exists canteen_profiles_phone_uidx
  on public.canteen_profiles (phone);

alter table public.canteen_profiles enable row level security;

-- Helper in private schema (never exposed as public RPC)
create schema if not exists private;

create or replace function private.canteen_current_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role
  from public.canteen_profiles p
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

revoke all on function private.canteen_current_role() from public;
grant execute on function private.canteen_current_role() to authenticated;

create policy "profiles_select_self_or_admin"
  on public.canteen_profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (select private.canteen_current_role()) in ('admin', 'staff')
  );

create policy "profiles_insert_self_customer_only"
  on public.canteen_profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'customer'
    and wallet_balance = 0
    and is_active = true
  );

create policy "profiles_update_self_safe_fields"
  on public.canteen_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.canteen_profiles p where p.id = (select auth.uid()))
    and wallet_balance = (select p.wallet_balance from public.canteen_profiles p where p.id = (select auth.uid()))
    and is_active = true
  );

create policy "profiles_update_admin"
  on public.canteen_profiles for update
  to authenticated
  using ((select private.canteen_current_role()) = 'admin')
  with check ((select private.canteen_current_role()) = 'admin');

-- 2. Dishes & Drinks Menu
create table if not exists public.canteen_dishes (
  id text primary key,
  name text not null,
  item_group text not null check (item_group in ('food', 'drink')),
  category text not null,
  stall text not null,
  price integer not null check (price >= 1000),
  prep_time integer not null default 4 check (prep_time between 1 and 60),
  description text default '',
  art_key text default 'com-tam',
  image_url text default '',
  is_daily_special boolean not null default true,
  in_stock boolean not null default true,
  sold_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists canteen_dishes_group_idx
  on public.canteen_dishes (item_group, in_stock, is_daily_special);

alter table public.canteen_dishes enable row level security;

create policy "dishes_select_public"
  on public.canteen_dishes for select
  to anon, authenticated
  using (true);

create policy "dishes_manage_staff_insert"
  on public.canteen_dishes for insert
  to authenticated
  with check ((select private.canteen_current_role()) in ('admin', 'staff'));

create policy "dishes_manage_staff_update"
  on public.canteen_dishes for update
  to authenticated
  using ((select private.canteen_current_role()) in ('admin', 'staff'))
  with check ((select private.canteen_current_role()) in ('admin', 'staff'));

create policy "dishes_delete_admin"
  on public.canteen_dishes for delete
  to authenticated
  using ((select private.canteen_current_role()) = 'admin');

-- 3. Daily Menu Note
create table if not exists public.canteen_daily_notes (
  id integer primary key default 1 check (id = 1),
  note_text text not null,
  updated_by uuid references public.canteen_profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.canteen_daily_notes enable row level security;

create policy "daily_notes_select_public"
  on public.canteen_daily_notes for select
  to anon, authenticated
  using (true);

create policy "daily_notes_upsert_staff"
  on public.canteen_daily_notes for all
  to authenticated
  using ((select private.canteen_current_role()) in ('admin', 'staff'))
  with check ((select private.canteen_current_role()) in ('admin', 'staff'));

-- 4. Orders
create table if not exists public.canteen_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.canteen_profiles (id) on delete restrict,
  customer_name text not null,
  customer_phone text not null,
  delivery_mode text not null check (delivery_mode in ('campus', 'outside', 'pickup')),
  building text default '',
  floor text default '',
  room text default '',
  outside_address text default '',
  customer_lat double precision,
  customer_lng double precision,
  distance_km numeric(6,2),
  pickup_slot text not null,
  payment_method text not null check (payment_method in ('vietqr', 'cash', 'wallet')),
  note text default '',
  status text not null default 'pending' check (status in ('pending', 'preparing', 'ready', 'completed', 'cancelled')),
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  promo_code text default '',
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists canteen_orders_user_idx on public.canteen_orders (user_id, created_at desc);
create index if not exists canteen_orders_status_idx on public.canteen_orders (status, created_at desc);

alter table public.canteen_orders enable row level security;

create policy "orders_select_owner_or_staff"
  on public.canteen_orders for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.canteen_current_role()) in ('admin', 'staff')
  );

create policy "orders_insert_owner_pending_only"
  on public.canteen_orders for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and reviewed = false
  );

create policy "orders_update_staff"
  on public.canteen_orders for update
  to authenticated
  using ((select private.canteen_current_role()) in ('admin', 'staff'))
  with check ((select private.canteen_current_role()) in ('admin', 'staff'));

-- 5. Customer Reviews
create table if not exists public.canteen_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.canteen_profiles (id) on delete cascade,
  user_name text not null,
  dish_id text not null default 'service',
  dish_name text not null,
  order_code text default '',
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 3 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists canteen_reviews_dish_idx on public.canteen_reviews (dish_id, created_at desc);

alter table public.canteen_reviews enable row level security;

create policy "reviews_select_public"
  on public.canteen_reviews for select
  to anon, authenticated
  using (true);

create policy "reviews_insert_owner"
  on public.canteen_reviews for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "reviews_delete_admin"
  on public.canteen_reviews for delete
  to authenticated
  using ((select private.canteen_current_role()) = 'admin');

-- 6. Wallet Top-Up Requests (Customer submits pending, Admin approves)
create table if not exists public.canteen_topup_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.canteen_profiles (id) on delete cascade,
  amount integer not null check (amount between 10000 and 5000000),
  transfer_note text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.canteen_profiles (id) on delete set null,
  reviewed_at timestamptz
);

create index if not exists canteen_topup_status_idx on public.canteen_topup_requests (status, created_at desc);

alter table public.canteen_topup_requests enable row level security;

create policy "topup_select_owner_or_admin"
  on public.canteen_topup_requests for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.canteen_current_role()) = 'admin'
  );

create policy "topup_insert_owner_pending"
  on public.canteen_topup_requests for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
  );

create policy "topup_update_admin"
  on public.canteen_topup_requests for update
  to authenticated
  using ((select private.canteen_current_role()) = 'admin')
  with check ((select private.canteen_current_role()) = 'admin');
