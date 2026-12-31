-- Migration 002: Quota enforcement, deliverable status transitions, and private storage bucket

-- 1. Enforce order quotas atomically on deliverables INSERT/UPDATE.
-- Cancelled and removed deliverables do NOT consume quota (removed items must be redone).
CREATE OR REPLACE FUNCTION public.enforce_deliverable_quota()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_post_quota integer;
  v_comment_quota integer;
  v_limit integer;
  v_used integer;
BEGIN
  -- Only check quota when the resulting row consumes a slot
  IF NEW.status IN ('cancelled', 'removed') THEN
    RETURN NEW;
  END IF;

  -- On UPDATE, skip if project, type, and active-slot status didn't change
  IF TG_OP = 'UPDATE'
     AND OLD.project_id = NEW.project_id
     AND OLD.type = NEW.type
     AND OLD.status NOT IN ('cancelled', 'removed') THEN
    RETURN NEW;
  END IF;

  -- Lock the parent order row to prevent concurrent over-allocation
  SELECT o.post_quota, o.comment_quota
    INTO v_post_quota, v_comment_quota
  FROM public.projects p
  JOIN public.orders o ON o.id = p.order_id
  WHERE p.id = NEW.project_id
  FOR UPDATE OF o;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parent project or order not found for project_id %', NEW.project_id;
  END IF;

  v_limit := CASE WHEN NEW.type = 'post' THEN v_post_quota ELSE v_comment_quota END;

  SELECT COUNT(*)::integer
    INTO v_used
  FROM public.deliverables d
  WHERE d.project_id = NEW.project_id
    AND d.type = NEW.type
    AND d.status NOT IN ('cancelled', 'removed')
    AND (TG_OP = 'INSERT' OR d.id <> NEW.id);

  IF v_used >= v_limit THEN
    RAISE EXCEPTION 'Quota exceeded: % of % % deliverables already used for this order',
      v_used, v_limit, NEW.type
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_deliverables_enforce_quota
  BEFORE INSERT OR UPDATE ON public.deliverables
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_deliverable_quota();

-- 2. Enforce valid deliverable status transitions and auto-stamp published_at.
CREATE OR REPLACE FUNCTION public.enforce_deliverable_status_transition()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_allowed boolean := false;
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  v_allowed := CASE OLD.status
    WHEN 'queued' THEN NEW.status IN ('drafting', 'cancelled')
    WHEN 'drafting' THEN NEW.status IN ('client_review', 'queued', 'cancelled')
    WHEN 'client_review' THEN NEW.status IN ('approved', 'changes_requested', 'cancelled')
    WHEN 'changes_requested' THEN NEW.status IN ('drafting', 'client_review', 'cancelled')
    WHEN 'approved' THEN NEW.status IN ('published', 'changes_requested', 'cancelled')
    WHEN 'published' THEN NEW.status IN ('removed')
    WHEN 'removed' THEN false
    WHEN 'cancelled' THEN NEW.status IN ('queued')
    ELSE false
  END;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Invalid deliverable status transition from % to %', OLD.status, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_deliverables_status_transition
  BEFORE UPDATE OF status ON public.deliverables
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_deliverable_status_transition();

-- 3. Dynamic quota summary helper (never hand-typed)
CREATE OR REPLACE FUNCTION public.get_project_quota_summary(p_project_id uuid)
RETURNS TABLE (
  post_quota integer,
  posts_used integer,
  posts_published integer,
  comment_quota integer,
  comments_used integer,
  comments_published integer
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    o.post_quota,
    COALESCE(COUNT(d.id) FILTER (WHERE d.type = 'post' AND d.status NOT IN ('cancelled', 'removed')), 0)::integer AS posts_used,
    COALESCE(COUNT(d.id) FILTER (WHERE d.type = 'post' AND d.status = 'published'), 0)::integer AS posts_published,
    o.comment_quota,
    COALESCE(COUNT(d.id) FILTER (WHERE d.type = 'comment' AND d.status NOT IN ('cancelled', 'removed')), 0)::integer AS comments_used,
    COALESCE(COUNT(d.id) FILTER (WHERE d.type = 'comment' AND d.status = 'published'), 0)::integer AS comments_published
  FROM public.projects p
  JOIN public.orders o ON o.id = p.order_id
  LEFT JOIN public.deliverables d ON d.project_id = p.id
  WHERE p.id = p_project_id
  GROUP BY o.post_quota, o.comment_quota;
$$;

-- 4. Private storage bucket for chat attachments (PNG, JPEG, WebP, PDF up to 5 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-attachments',
  'chat-attachments',
  false,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
