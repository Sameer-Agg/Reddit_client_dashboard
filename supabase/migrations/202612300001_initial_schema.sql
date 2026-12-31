-- Migration 001: Initial schema for RedditOps Agency Client Portal
-- UUID primary keys, created_at/updated_at on every table, FKs, indexes, and constraints.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared trigger function to maintain updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles (extends auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client')),
  company text,
  telegram_handle text,
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_is_active ON public.profiles(is_active);

-- 2. packages
CREATE TABLE public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  post_quota integer NOT NULL CHECK (post_quota >= 0),
  comment_quota integer NOT NULL CHECK (comment_quota >= 0),
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_packages_is_active ON public.packages(is_active);

-- 3. orders (quotas and package_name snapshotted at purchase)
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  package_id uuid NOT NULL REFERENCES public.packages(id) ON DELETE RESTRICT,
  package_name text NOT NULL,
  post_quota integer NOT NULL CHECK (post_quota >= 0),
  comment_quota integer NOT NULL CHECK (comment_quota >= 0),
  source text NOT NULL DEFAULT 'telegram' CHECK (source IN ('telegram', 'bhw', 'other')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_client_id ON public.orders(client_id);
CREATE INDEX idx_orders_package_id ON public.orders(package_id);
CREATE INDEX idx_orders_payment_status ON public.orders(payment_status);

-- 4. projects (1:1 with order)
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  brand_name text NOT NULL,
  goals text,
  target_subreddits text[] NOT NULL DEFAULT '{}',
  keywords text[] NOT NULL DEFAULT '{}',
  dos_and_donts text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_client_id ON public.projects(client_id);
CREATE INDEX idx_projects_status ON public.projects(status);

-- 5. contributors (admin-only)
CREATE TABLE public.contributors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact text,
  reddit_username text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'in_use', 'paused', 'suspended')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contributors_status ON public.contributors(status);

-- 6. brand_accounts (client-owned Reddit accounts)
CREATE TABLE public.brand_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reddit_username text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, reddit_username)
);

CREATE INDEX idx_brand_accounts_client_id ON public.brand_accounts(client_id);

-- 7. assignments (project <-> contributor)
CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contributor_id uuid NOT NULL REFERENCES public.contributors(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, contributor_id)
);

CREATE INDEX idx_assignments_project_id ON public.assignments(project_id);
CREATE INDEX idx_assignments_contributor_id ON public.assignments(contributor_id);

-- 8. deliverables
CREATE TABLE public.deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('post', 'comment')),
  subreddit text NOT NULL,
  draft text,
  disclosure_text text,
  publisher_type text NOT NULL CHECK (publisher_type IN ('contributor', 'brand_account')),
  contributor_id uuid REFERENCES public.contributors(id) ON DELETE RESTRICT,
  brand_account_id uuid REFERENCES public.brand_accounts(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'queued' CHECK (
    status IN (
      'queued',
      'drafting',
      'client_review',
      'approved',
      'published',
      'changes_requested',
      'removed',
      'cancelled'
    )
  ),
  due_date date,
  live_url text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deliverables_publisher_xor CHECK (
    (publisher_type = 'contributor' AND contributor_id IS NOT NULL AND brand_account_id IS NULL)
    OR
    (publisher_type = 'brand_account' AND brand_account_id IS NOT NULL AND contributor_id IS NULL)
  ),
  CONSTRAINT deliverables_published_requirements CHECK (
    status <> 'published'
    OR (
      disclosure_text IS NOT NULL AND length(trim(disclosure_text)) > 0
      AND live_url IS NOT NULL AND length(trim(live_url)) > 0
    )
  )
);

CREATE INDEX idx_deliverables_project_id ON public.deliverables(project_id);
CREATE INDEX idx_deliverables_status ON public.deliverables(status);
CREATE INDEX idx_deliverables_type ON public.deliverables(type);
CREATE INDEX idx_deliverables_due_date ON public.deliverables(due_date);

-- 9. deliverable_events (status history and change requests)
CREATE TABLE public.deliverable_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid NOT NULL REFERENCES public.deliverables(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  from_status text,
  to_status text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_deliverable_events_deliverable_id ON public.deliverable_events(deliverable_id, created_at DESC);

-- 10. messages (project chat)
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT messages_body_or_attachment CHECK (
    length(trim(body)) > 0 OR (attachment_path IS NOT NULL AND length(trim(attachment_path)) > 0)
  )
);

CREATE INDEX idx_messages_project_created ON public.messages(project_id, created_at ASC);
CREATE INDEX idx_messages_unread ON public.messages(project_id, read_at) WHERE read_at IS NULL;

-- 11. internal_notes (admin-only)
CREATE TABLE public.internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_internal_notes_project_id ON public.internal_notes(project_id, created_at DESC);

-- 12. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, read_at, created_at DESC);

-- 13. audit_logs (admin-only)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- Apply updated_at triggers to all 13 tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'packages',
    'orders',
    'projects',
    'contributors',
    'brand_accounts',
    'assignments',
    'deliverables',
    'deliverable_events',
    'messages',
    'internal_notes',
    'notifications',
    'audit_logs'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;
