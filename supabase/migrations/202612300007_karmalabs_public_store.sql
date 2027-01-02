-- Migration 007: KarmaLabs public storefront (anonymous accounts showcase + public orders for Cryptomus/Telegram)

-- 1. Public-safe anonymous showcase fields on contributors (never exposes reddit_username, name, contact, or notes publicly)
ALTER TABLE public.contributors
  ADD COLUMN IF NOT EXISTS account_age_years numeric(4,1) CHECK (account_age_years IS NULL OR account_age_years >= 0),
  ADD COLUMN IF NOT EXISTS karma integer CHECK (karma IS NULL OR karma >= 0),
  ADD COLUMN IF NOT EXISTS niche text;

-- 2. Public orders table (created from /order before/without client login)
CREATE TABLE IF NOT EXISTS public.public_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  package_id uuid REFERENCES public.packages(id) ON DELETE SET NULL,
  plan_name text NOT NULL,
  post_count integer NOT NULL DEFAULT 0 CHECK (post_count >= 0),
  comment_count integer NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  unit_post_price_cents integer NOT NULL DEFAULT 4900 CHECK (unit_post_price_cents >= 0),
  unit_comment_price_cents integer NOT NULL DEFAULT 3900 CHECK (unit_comment_price_cents >= 0),
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  contact_handle text,
  website text,
  preferred_subreddits text,
  notes text,
  payment_method text NOT NULL DEFAULT 'cryptomus' CHECK (payment_method IN ('cryptomus', 'telegram')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  cryptomus_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT public_orders_nonzero_items CHECK (post_count + comment_count > 0)
);

CREATE INDEX IF NOT EXISTS idx_public_orders_created_at ON public.public_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_public_orders_payment_status ON public.public_orders(payment_status);

DROP TRIGGER IF EXISTS trg_public_orders_updated_at ON public.public_orders;
CREATE TRIGGER trg_public_orders_updated_at
  BEFORE UPDATE ON public.public_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.public_orders ENABLE ROW LEVEL SECURITY;

-- Admin-only direct table access; public order creation runs through a validated, rate-limited Server Action
DROP POLICY IF EXISTS "public_orders_admin_all" ON public.public_orders;
CREATE POLICY "public_orders_admin_all" ON public.public_orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
