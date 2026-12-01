create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  password_hash text not null,
  role text not null default 'customer',
  created_at timestamptz default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price numeric(10, 2) not null check (price >= 0),
  category text not null default 'general',
  stock int not null default 0 check (stock >= 0),
  image_url text default '',
  created_at timestamptz default now()
);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  product_id uuid not null references products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  unique (user_id, product_id)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  status text not null default 'PLACED_MOCK',
  created_at timestamptz default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity int not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0)
);

insert into products (name, description, price, category, stock)
values
  ('ESP32 DevKit', 'Wi-Fi and Bluetooth microcontroller board', 250.00, 'microcontrollers', 20),
  ('220 Ohm Resistor Pack', 'Carbon film resistors for current limiting', 25.00, 'passives', 100),
  ('5mm LED Assortment', 'Mixed color through-hole LEDs', 40.00, 'leds', 75)
on conflict do nothing;