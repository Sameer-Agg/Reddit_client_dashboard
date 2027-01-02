-- Migration 006: Allow custom-quota orders without a package + admin-only client credentials view

-- 1. Allow orders without a predefined package when admin enters custom post/comment quotas
ALTER TABLE public.orders
  ALTER COLUMN package_id DROP NOT NULL;

-- 2. Admin-only credentials store so admins can view/copy client passwords
CREATE TABLE IF NOT EXISTS public.client_credentials (
  client_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  password_plain text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_client_credentials_updated_at ON public.client_credentials;
CREATE TRIGGER trg_client_credentials_updated_at
  BEFORE UPDATE ON public.client_credentials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.client_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "client_credentials_admin_all" ON public.client_credentials;
CREATE POLICY "client_credentials_admin_all" ON public.client_credentials
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
