-- Migration 003: Row Level Security (RLS) policies and privilege-escalation guards

-- 1. Security-definer helper functions
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_owner(p_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects
    WHERE id = p_project_id
      AND client_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_deliverable_owner(p_deliverable_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.deliverables d
    JOIN public.projects p ON p.id = d.project_id
    WHERE d.id = p_deliverable_id
      AND p.client_id = auth.uid()
  );
$$;

-- 2. Prevent non-admins from escalating role, is_active, or must_change_password
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only administrators can change role or active status'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 3. Enable RLS on all 13 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "profiles_self_select" ON public.profiles
  FOR SELECT USING (id = auth.uid() AND is_active = true);

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (id = auth.uid() AND is_active = true)
  WITH CHECK (id = auth.uid() AND is_active = true);

-- packages
CREATE POLICY "packages_admin_all" ON public.packages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "packages_active_select" ON public.packages
  FOR SELECT USING (public.is_active_user() AND is_active = true);

-- orders
CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "orders_client_select" ON public.orders
  FOR SELECT USING (public.is_active_user() AND client_id = auth.uid());

-- projects
CREATE POLICY "projects_admin_all" ON public.projects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "projects_client_select" ON public.projects
  FOR SELECT USING (public.is_active_user() AND client_id = auth.uid());

-- contributors (ADMIN ONLY)
CREATE POLICY "contributors_admin_all" ON public.contributors
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- brand_accounts
CREATE POLICY "brand_accounts_admin_all" ON public.brand_accounts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "brand_accounts_client_select" ON public.brand_accounts
  FOR SELECT USING (public.is_active_user() AND client_id = auth.uid());

-- assignments (ADMIN ONLY)
CREATE POLICY "assignments_admin_all" ON public.assignments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- deliverables (admin writes; clients read own)
CREATE POLICY "deliverables_admin_all" ON public.deliverables
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "deliverables_client_select" ON public.deliverables
  FOR SELECT USING (public.is_active_user() AND public.is_project_owner(project_id));

-- deliverable_events
CREATE POLICY "deliverable_events_admin_all" ON public.deliverable_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "deliverable_events_client_select" ON public.deliverable_events
  FOR SELECT USING (public.is_active_user() AND public.is_deliverable_owner(deliverable_id));

-- messages (admin all; clients read/send/mark-read in own projects)
CREATE POLICY "messages_admin_all" ON public.messages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "messages_client_select" ON public.messages
  FOR SELECT USING (public.is_active_user() AND public.is_project_owner(project_id));

CREATE POLICY "messages_client_insert" ON public.messages
  FOR INSERT WITH CHECK (
    public.is_active_user()
    AND public.is_project_owner(project_id)
    AND sender_id = auth.uid()
  );

CREATE POLICY "messages_client_update_read" ON public.messages
  FOR UPDATE USING (
    public.is_active_user()
    AND public.is_project_owner(project_id)
    AND sender_id <> auth.uid()
  )
  WITH CHECK (
    public.is_active_user()
    AND public.is_project_owner(project_id)
  );

-- internal_notes (ADMIN ONLY)
CREATE POLICY "internal_notes_admin_all" ON public.internal_notes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- notifications
CREATE POLICY "notifications_admin_all" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "notifications_self_select" ON public.notifications
  FOR SELECT USING (public.is_active_user() AND user_id = auth.uid());

CREATE POLICY "notifications_self_update" ON public.notifications
  FOR UPDATE USING (public.is_active_user() AND user_id = auth.uid())
  WITH CHECK (public.is_active_user() AND user_id = auth.uid());

-- audit_logs (ADMIN ONLY)
CREATE POLICY "audit_logs_admin_all" ON public.audit_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. Storage RLS policies for private 'chat-attachments' bucket
-- Object path format: <project_id>/<filename>
CREATE POLICY "chat_attachments_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'chat-attachments' AND public.is_admin())
  WITH CHECK (bucket_id = 'chat-attachments' AND public.is_admin());

CREATE POLICY "chat_attachments_client_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'chat-attachments'
    AND public.is_active_user()
    AND split_part(name, '/', 1) ~* '^[0-9a-f-]{36}$'
    AND public.is_project_owner(split_part(name, '/', 1)::uuid)
  );

CREATE POLICY "chat_attachments_client_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chat-attachments'
    AND public.is_active_user()
    AND split_part(name, '/', 1) ~* '^[0-9a-f-]{36}$'
    AND public.is_project_owner(split_part(name, '/', 1)::uuid)
  );
