-- Only needed if you already ran migrate_existing.sql BEFORE the recommendation feature was added.
-- Adds the one new table. Safe to run more than once.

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
