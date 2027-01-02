"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/features/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { err, ok, type ActionResult } from "@/lib/errors";
import { z } from "zod";

const idSchema = z.string().uuid();

export async function markNotificationReadAction(
  notificationId: string
): Promise<ActionResult<{ id: string }>> {
  const { userId } = await requireAuth();
  const parsed = idSchema.safeParse(notificationId);
  if (!parsed.success) {
    return err("VALIDATION_ERROR", "Invalid notification ID.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .eq("user_id", userId);

  if (error) return err("INTERNAL_ERROR", error.message);

  revalidatePath("/portal/notifications");
  return ok({ id: parsed.data });
}

export async function markAllNotificationsReadAction(): Promise<
  ActionResult<{ updated: true }>
> {
  const { userId } = await requireAuth();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);

  if (error) return err("INTERNAL_ERROR", error.message);

  revalidatePath("/portal/notifications");
  return ok({ updated: true });
}

export async function clearAllNotificationsAction(): Promise<
  ActionResult<{ cleared: true }>
> {
  const { userId } = await requireAuth();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("notifications")
    .delete()
    .eq("user_id", userId);

  if (error) return err("INTERNAL_ERROR", error.message);

  revalidatePath("/portal/notifications");
  return ok({ cleared: true });
}
