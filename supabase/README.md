# Supabase Migrations & Seed Guide

## Files
1. `migrations/202612300001_initial_schema.sql` — All 13 tables, UUID keys, `created_at`/`updated_at` triggers, indexes, and constraints.
2. `migrations/202612300002_quota_and_transitions.sql` — Atomic quota enforcement trigger, deliverable status transition trigger, `get_project_quota_summary()`, and private `chat-attachments` storage bucket.
3. `migrations/202612300003_rls_policies.sql` — Row Level Security policies and privilege-escalation guards.
4. `migrations/202612300004_realtime_and_notifications.sql` — Enables Realtime on messages and notifications.
5. `migrations/202612300005_plan_and_progress.sql` — Hardened profile guard, `project_brand_accounts` (assign Reddit accounts per project), and Realtime for deliverables/events.
6. `seed.sql` — Idempotent starter packages (`Starter`, `Growth`, `Scale`) and sample contributors.

## Applying to Your Supabase Project

### Option A: Supabase Dashboard SQL Editor
1. Open your Supabase project → **SQL Editor**.
2. Run `migrations/202612300001_initial_schema.sql` through `migrations/202612300005_plan_and_progress.sql` in order.
3. Run `seed.sql`.

### Option B: Supabase CLI
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```
