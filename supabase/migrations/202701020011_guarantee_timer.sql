-- Migration 011: 7-day guarantee timer on tasks & deliverables + redo tracking

ALTER TABLE public.project_tasks
  ADD COLUMN IF NOT EXISTS contributor_id uuid REFERENCES public.contributors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS guarantee_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS guarantee_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS removed_within_guarantee boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS redo_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.project_tasks
  DROP CONSTRAINT IF EXISTS project_tasks_status_check;

ALTER TABLE public.project_tasks
  ADD CONSTRAINT project_tasks_status_check
  CHECK (status IN ('submitted', 'in_progress', 'completed', 'needs_info', 'removed'));

ALTER TABLE public.deliverables
  ADD COLUMN IF NOT EXISTS guarantee_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS guarantee_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS removed_within_guarantee boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS redo_count integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_project_tasks_guarantee_expires
  ON public.project_tasks(guarantee_expires_at)
  WHERE guarantee_expires_at IS NOT NULL;
