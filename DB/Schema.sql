create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

create table public.addresses (
  address_id   bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  governorate  text not null,
  city         text not null,
  street       text not null,
  phone        text not null,
  created_at   timestamptz not null default now()
);

create table public.categories (
  category_id  bigint generated always as identity primary key,
  parent_id    bigint references public.categories(category_id) on delete set null,
  name_en      text not null,
  name_ar      text
);

-- One brand has many products (1 : many). A product may have no brand (brand_id NULL).
create table public.brands (
  brand_id  bigint generated always as identity primary key,
  name      text not null,
  logo_url  text
);
-- Case-insensitive uniqueness: "Arduino" and "arduino" count as the same brand.
create unique index brands_name_lower_key on public.brands (lower(name));

create table public.products (
  product_id   bigint generated always as identity primary key,
  category_id  bigint references public.categories(category_id) on delete set null,
  brand_id     bigint references public.brands(brand_id) on delete set null,
  sku          text unique,
  name_en      text not null,
  name_ar      text,
  description  text,
  price        numeric(10,2) not null check (price >= 0),
  stock_qty    integer not null default 0 check (stock_qty >= 0),
  image_url    text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

create table public.carts (
  cart_id     bigint generated always as identity primary key,
  user_id     uuid not null unique references public.profiles(id) on delete cascade,
  updated_at  timestamptz not null default now()
);

create table public.cart_items (
  cart_item_id  bigint generated always as identity primary key,
  cart_id       bigint not null references public.carts(cart_id) on delete cascade,
  product_id    bigint not null references public.products(product_id) on delete cascade,
  quantity      integer not null check (quantity > 0),
  unique (cart_id, product_id)
);

create table public.orders (
  order_id      bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles(id),
  address_id    bigint not null references public.addresses(address_id),
  status        text not null default 'pending'
                check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  subtotal      numeric(10,2) not null check (subtotal >= 0),
  shipping_fee  numeric(10,2) not null default 0 check (shipping_fee >= 0),
  total         numeric(10,2) not null check (total >= 0),
  created_at    timestamptz not null default now()
);

create table public.order_items (
  order_item_id  bigint generated always as identity primary key,
  order_id       bigint not null references public.orders(order_id) on delete cascade,
  product_id     bigint not null references public.products(product_id),
  product_name   text not null,                                  -- name at purchase time
  quantity       integer not null check (quantity > 0),
  unit_price     numeric(10,2) not null check (unit_price >= 0)  -- price at purchase time
);

create table public.payments (
  payment_id  bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(order_id) on delete cascade,
  method      text not null check (method in ('cash_on_delivery', 'card', 'wallet')),
  status      text not null default 'pending'
              check (status in ('pending', 'paid', 'failed', 'refunded')),
  amount      numeric(10,2) not null check (amount >= 0),
  paid_at     timestamptz
);

create table public.reviews (
  review_id   bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  product_id  bigint not null references public.products(product_id) on delete cascade,
  rating      integer not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.special_requests (
  request_id   bigint generated always as identity primary key,
  user_id      uuid references public.profiles(id) on delete set null,  -- null = guest
  name         text not null,
  contact      text not null,
  description  text not null,
  status       text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  created_at   timestamptz not null default now()
);

-- ============ INDEXES ============
-- Postgres does NOT index foreign keys automatically.

create index on public.addresses (user_id);
create index on public.categories (parent_id);
create index on public.products (category_id);
create index on public.products (brand_id);
create index on public.cart_items (cart_id);
create index on public.cart_items (product_id);
create index on public.orders (user_id);
create index on public.orders (address_id);
create index on public.order_items (order_id);
create index on public.order_items (product_id);
create index on public.payments (order_id);
create index on public.reviews (product_id);
create index on public.special_requests (user_id);

-- ============ HELPER FUNCTIONS ============
-- They live in a "private" schema, which the Supabase API does not expose,
-- so nobody can call them as /rpc endpoints. They are SECURITY DEFINER so they can
-- read profiles without triggering RLS on profiles (which would loop forever).
-- search_path = '' forces every name inside to be fully qualified (prevents hijacking).

create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- The current user's role, or NULL if logged out / no profile.
create function private.my_role() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = (select auth.uid()) $$;

-- True only for a logged-in admin. Never returns NULL.
create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(private.my_role() = 'admin', false) $$;

revoke all on function private.my_role()  from public;
revoke all on function private.is_admin() from public;
grant execute on function private.my_role()  to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
-- (anon needs execute because RLS policies on public tables call is_admin() for logged-out visitors too.)

-- ============ SIGNUP TRIGGER ============
-- Creates a profile row for every new auth user.
-- The role is NEVER read from signup metadata (users control that data),
-- so everyone starts as 'customer'. Promote admins manually.

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Optional: backfill profiles for users who signed up BEFORE this script ran.
-- insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- ============ ROW LEVEL SECURITY ============

alter table public.profiles         enable row level security;
alter table public.addresses        enable row level security;
alter table public.categories       enable row level security;
alter table public.brands           enable row level security;
alter table public.products         enable row level security;
alter table public.carts            enable row level security;
alter table public.cart_items       enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;
alter table public.payments         enable row level security;
alter table public.reviews          enable row level security;
alter table public.special_requests enable row level security;

-- profiles: read own row (admins read all); update own row but never your own role.
-- No insert policy (the trigger creates profiles) and no delete policy (cascades from auth).
create policy "profiles read own or admin" on public.profiles
  for select using (id = (select auth.uid()) or private.is_admin());
create policy "profiles update own" on public.profiles
  for update using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = private.my_role());

-- addresses: users manage their own; admins can read them to ship orders.
create policy "addresses own" on public.addresses
  for all using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "addresses admin read" on public.addresses
  for select using (private.is_admin());

-- catalog (categories, brands, products): anyone can read, only admins can write.
create policy "categories public read" on public.categories
  for select using (true);
create policy "categories admin write" on public.categories
  for all using (private.is_admin()) with check (private.is_admin());

create policy "brands public read" on public.brands
  for select using (true);
create policy "brands admin write" on public.brands
  for all using (private.is_admin()) with check (private.is_admin());

create policy "products public read" on public.products
  for select using (is_active or private.is_admin());
create policy "products admin write" on public.products
  for all using (private.is_admin()) with check (private.is_admin());

-- cart: own only.
create policy "carts own" on public.carts
  for all using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "cart_items own" on public.cart_items
  for all using (
    exists (select 1 from public.carts c
            where c.cart_id = cart_items.cart_id and c.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.carts c
            where c.cart_id = cart_items.cart_id and c.user_id = (select auth.uid()))
  );

-- orders / order_items / payments: users can only READ their own.
-- Creating orders must go through your backend (service role key, which bypasses RLS)
-- or a SECURITY DEFINER function, so users can't set their own prices or status.
create policy "orders read own" on public.orders
  for select using (user_id = (select auth.uid()) or private.is_admin());
create policy "orders admin update" on public.orders
  for update using (private.is_admin()) with check (private.is_admin());

create policy "order_items read own" on public.order_items
  for select using (
    private.is_admin() or exists (
      select 1 from public.orders o
      where o.order_id = order_items.order_id and o.user_id = (select auth.uid()))
  );

create policy "payments read own" on public.payments
  for select using (
    private.is_admin() or exists (
      select 1 from public.orders o
      where o.order_id = payments.order_id and o.user_id = (select auth.uid()))
  );
create policy "payments admin update" on public.payments
  for update using (private.is_admin()) with check (private.is_admin());

-- reviews: public read, write only your own.
create policy "reviews public read" on public.reviews
  for select using (true);
create policy "reviews insert own" on public.reviews
  for insert with check (user_id = (select auth.uid()));
create policy "reviews update own" on public.reviews
  for update using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "reviews delete own" on public.reviews
  for delete using (user_id = (select auth.uid()) or private.is_admin());

-- special requests: anyone (even guests) can submit, but only as 'new' and only as themselves;
-- read own (admins read all); only admins change the status.
create policy "special_requests insert" on public.special_requests
  for insert with check (
    status = 'new' and (user_id is null or user_id = (select auth.uid()))
  );
create policy "special_requests read own" on public.special_requests
  for select using (user_id = (select auth.uid()) or private.is_admin());
create policy "special_requests admin update" on public.special_requests
  for update using (private.is_admin()) with check (private.is_admin());