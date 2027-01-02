-- Migration 008: Username login/availability + 25-minute order expiry & Cryptomus/Telegram provisioning

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

ALTER TABLE public.public_orders
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS telegram_handle text,
  ADD COLUMN IF NOT EXISTS paid_via text CHECK (paid_via IS NULL OR paid_via IN ('cryptomus', 'telegram')),
  ADD COLUMN IF NOT EXISTS provisioned_client_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS provisioned_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS setup_token text,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '25 minutes');

CREATE INDEX IF NOT EXISTS idx_public_orders_username_lower
  ON public.public_orders (lower(username))
  WHERE username IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_public_orders_expires_at
  ON public.public_orders (expires_at)
  WHERE payment_status = 'pending';
