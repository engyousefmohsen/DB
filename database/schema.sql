-- MEGATRONICS database schema (Supabase / PostgreSQL)
-- Run this once in the Supabase SQL editor on a fresh project.
-- It is the DB team's schema, cleaned up:
--   * removed the old public.users table (it stored plain passwords and duplicated Supabase Auth)
--   * added the profile trigger, so a profile is created automatically at signup
--   * added unique constraints the app relies on
--   * turned on Row Level Security (the backend uses the service-role key, which bypasses it)

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'customer' CHECK (role = ANY (ARRAY['customer','admin'])),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE public.addresses (
  address_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL,
  governorate text NOT NULL,
  city text NOT NULL,
  street text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT addresses_pkey PRIMARY KEY (address_id),
  CONSTRAINT addresses_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);

CREATE TABLE public.categories (
  category_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  parent_id bigint,
  name_en text NOT NULL,
  name_ar text,
  CONSTRAINT categories_pkey PRIMARY KEY (category_id),
  CONSTRAINT categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.categories(category_id)
);

CREATE TABLE public.brands (
  brand_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  name text NOT NULL UNIQUE,
  logo_url text,
  CONSTRAINT brands_pkey PRIMARY KEY (brand_id)
);

CREATE TABLE public.products (
  product_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  category_id bigint,
  brand_id bigint,
  sku text UNIQUE,
  name_en text NOT NULL,
  name_ar text,
  description text,
  price numeric NOT NULL CHECK (price >= 0),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_pkey PRIMARY KEY (product_id),
  CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(category_id),
  CONSTRAINT products_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(brand_id)
);

CREATE TABLE public.carts (
  cart_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL UNIQUE,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT carts_pkey PRIMARY KEY (cart_id),
  CONSTRAINT carts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);

CREATE TABLE public.cart_items (
  cart_item_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  cart_id bigint NOT NULL,
  product_id bigint NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  CONSTRAINT cart_items_pkey PRIMARY KEY (cart_item_id),
  CONSTRAINT cart_items_cart_product_key UNIQUE (cart_id, product_id),
  CONSTRAINT cart_items_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES public.carts(cart_id) ON DELETE CASCADE,
  CONSTRAINT cart_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id)
);

CREATE TABLE public.orders (
  order_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL,
  address_id bigint NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','paid','shipped','delivered','cancelled'])),
  subtotal numeric NOT NULL CHECK (subtotal >= 0),
  shipping_fee numeric NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total numeric NOT NULL CHECK (total >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_pkey PRIMARY KEY (order_id),
  CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT orders_address_id_fkey FOREIGN KEY (address_id) REFERENCES public.addresses(address_id)
);

CREATE TABLE public.order_items (
  order_item_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  order_id bigint NOT NULL,
  product_id bigint NOT NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric NOT NULL CHECK (unit_price >= 0),
  CONSTRAINT order_items_pkey PRIMARY KEY (order_item_id),
  CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id),
  CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id)
);

CREATE TABLE public.payments (
  payment_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  order_id bigint NOT NULL,
  method text NOT NULL CHECK (method = ANY (ARRAY['cash_on_delivery','card','wallet'])),
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','paid','failed','refunded'])),
  amount numeric NOT NULL CHECK (amount >= 0),
  paid_at timestamptz,
  CONSTRAINT payments_pkey PRIMARY KEY (payment_id),
  CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id)
);

CREATE TABLE public.reviews (
  review_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL,
  product_id bigint NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reviews_pkey PRIMARY KEY (review_id),
  CONSTRAINT reviews_one_per_user_product UNIQUE (user_id, product_id),
  CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id)
);

CREATE TABLE public.special_requests (
  request_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid,
  name text NOT NULL,
  contact text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status = ANY (ARRAY['new','in_progress','done'])),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT special_requests_pkey PRIMARY KEY (request_id),
  CONSTRAINT special_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);

CREATE INDEX products_category_idx ON public.products (category_id);
CREATE INDEX products_brand_idx ON public.products (brand_id);
CREATE INDEX orders_user_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX reviews_product_idx ON public.reviews (product_id);

-- ---------------------------------------------------------------------------
-- Create a profile automatically whenever someone signs up through Supabase Auth.
-- Role is ALWAYS 'customer' here: nobody can make themselves admin at signup.
-- Promote an admin by hand:  UPDATE public.profiles SET role='admin' WHERE id='<uuid>';
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security.
-- The Supabase "anon" key is public (anyone can read it from a browser), so with
-- RLS off anyone could read or change every table. Our Express backend uses the
-- service-role key, which bypasses RLS, so we simply deny everything else.
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.special_requests ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Search history: feeds the "Recommended for you" suggestions.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.search_history (
  search_id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL,
  query text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT search_history_pkey PRIMARY KEY (search_id),
  CONSTRAINT search_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS search_history_user_idx ON public.search_history (user_id, created_at DESC);
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
