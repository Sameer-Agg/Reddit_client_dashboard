-- Migration 009: Client-submitted tasks, post/comment ideas, PDF attachments, and admin progress updates

CREATE TABLE IF NOT EXISTS public.project_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  task_type text NOT NULL DEFAULT 'comment_idea'
    CHECK (task_type IN ('post_idea', 'comment_idea', 'general_task')),
  title text NOT NULL,
  subreddit text,
  details text,
  attachment_path text,
  attachment_name text,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'in_progress', 'completed', 'needs_info')),
  admin_note text,
  live_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_tasks_project_id ON public.project_tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_status ON public.project_tasks(status);

DROP TRIGGER IF EXISTS trg_project_tasks_updated_at ON public.project_tasks;
CREATE TRIGGER trg_project_tasks_updated_at
  BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "project_tasks_admin_all" ON public.project_tasks;
CREATE POLICY "project_tasks_admin_all" ON public.project_tasks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_tasks_client_select" ON public.project_tasks;
CREATE POLICY "project_tasks_client_select" ON public.project_tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_tasks.project_id
        AND p.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "project_tasks_client_insert" ON public.project_tasks;
CREATE POLICY "project_tasks_client_insert" ON public.project_tasks
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_tasks.project_id
        AND p.client_id = auth.uid()
    )
  );

-- Allow up to 10 MB for PDF briefs & screenshots in chat-attachments bucket
UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'chat-attachments';

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.project_tasks;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
