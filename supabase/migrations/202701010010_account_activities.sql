-- Migration 010: Per-account activity log (where each assigned Reddit account was used, comments/posts made, live URLs)

CREATE TABLE IF NOT EXISTS public.account_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contributor_id uuid NOT NULL REFERENCES public.contributors(id) ON DELETE CASCADE,
  activity_type text NOT NULL DEFAULT 'comment'
    CHECK (activity_type IN ('post', 'comment')),
  subreddit text NOT NULL,
  summary text NOT NULL,
  live_url text,
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'in_progress', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_activities_project_id ON public.account_activities(project_id);
CREATE INDEX IF NOT EXISTS idx_account_activities_contributor_id ON public.account_activities(contributor_id);

DROP TRIGGER IF EXISTS trg_account_activities_updated_at ON public.account_activities;
CREATE TRIGGER trg_account_activities_updated_at
  BEFORE UPDATE ON public.account_activities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.account_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "account_activities_admin_all" ON public.account_activities;
CREATE POLICY "account_activities_admin_all" ON public.account_activities
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "account_activities_client_select" ON public.account_activities;
CREATE POLICY "account_activities_client_select" ON public.account_activities
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = account_activities.project_id
        AND p.client_id = auth.uid()
    )
  );

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.account_activities;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
