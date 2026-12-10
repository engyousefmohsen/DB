-- Run this INSTEAD of schema.sql if the DB team's tables already exist on Supabase.
-- It only applies the differences. Read the two warnings first.
--
-- WARNING 1: the UNIQUE constraints below fail if you already have duplicate rows
--            (e.g. the same product twice in one cart). Delete the duplicates first.
-- WARNING 2: DROP TABLE users deletes that table. It is not used by the app any more
--            (logins now go through Supabase Auth). Check it holds nothing you need.

DROP TABLE IF EXISTS public.users;

ALTER TABLE public.brands     ADD CONSTRAINT brands_name_key UNIQUE (name);
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_cart_product_key UNIQUE (cart_id, product_id);
ALTER TABLE public.reviews    ADD CONSTRAINT reviews_one_per_user_product UNIQUE (user_id, product_id);

CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category_id);
CREATE INDEX IF NOT EXISTS products_brand_idx    ON public.products (brand_id);
CREATE INDEX IF NOT EXISTS orders_user_idx       ON public.orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reviews_product_idx   ON public.reviews (product_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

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

-- Then also run place_order.sql.
