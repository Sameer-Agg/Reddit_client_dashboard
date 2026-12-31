import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface AuditEventInput {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

/** Write an immutable admin action record to audit_logs (server-only). */
export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.from("audit_logs").insert({
    actor_id: input.actorId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  });
}
