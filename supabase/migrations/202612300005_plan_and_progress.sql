-- Migration 005: Admin plan updates, Reddit account assignment, and live client progress

-- 1. Harden the profile guard. The original trigger only protected role and is_active,
--    which allowed a client to clear must_change_password on their own profile row.
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.must_change_password IS DISTINCT FROM OLD.must_change_password THEN
      RAISE EXCEPTION 'Only administrators can change role, active status, or password-change state'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Assign specific Reddit brand accounts to a project so admins can control
--    which official accounts work on each client campaign and clients can see them.
CREATE TABLE IF NOT EXISTS public.project_brand_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  brand_account_id uuid NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, brand_account_id)
);

CREATE INDEX IF NOT EXISTS idx_project_brand_accounts_project_id
  ON public.project_brand_accounts(project_id);
CREATE INDEX IF NOT EXISTS idx_project_brand_accounts_brand_account_id
  ON public.project_brand_accounts(brand_account_id);

DROP TRIGGER IF EXISTS trg_project_brand_accounts_updated_at ON public.project_brand_accounts;
CREATE TRIGGER trg_project_brand_accounts_updated_at
  BEFORE UPDATE ON public.project_brand_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_brand_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "project_brand_accounts_admin_all" ON public.project_brand_accounts;
CREATE POLICY "project_brand_accounts_admin_all" ON public.project_brand_accounts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_brand_accounts_client_select" ON public.project_brand_accounts;
CREATE POLICY "project_brand_accounts_client_select" ON public.project_brand_accounts
  FOR SELECT USING (public.is_active_user() AND public.is_project_owner(project_id));

-- 3. Enable Supabase Realtime for deliverables and their event history so clients
--    watching the portal see progress updates without a manual refresh.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'deliverables'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.deliverables;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'deliverable_events'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.deliverable_events;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'project_brand_accounts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.project_brand_accounts;
  END IF;
END $$;
