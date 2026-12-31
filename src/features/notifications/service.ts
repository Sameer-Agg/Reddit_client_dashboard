import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendTelegramAlert } from "@/features/notifications/telegram";

export interface NotifyUserInput {
  userId: string;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
}

/** Create an in-app notification for a specific user and optionally send a Telegram alert. */
export async function notifyUser(input: NotifyUserInput): Promise<void> {
  const admin = createSupabaseAdminClient();

  await admin.from("notifications").insert({
    user_id: input.userId,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    link: input.link ?? null,
  });

  if (process.env.TELEGRAM_BOT_TOKEN) {
    const { data: profile } = await admin
      .from("profiles")
      .select("telegram_handle")
      .eq("id", input.userId)
      .single<{ telegram_handle: string | null }>();

    if (profile?.telegram_handle) {
      await sendTelegramAlert({
        chatIdOrHandle: profile.telegram_handle,
        text: `${input.title}${input.body ? `\n${input.body}` : ""}`,
      });
    }
  }
}

/** Notify all active admin users of a client action or message. */
export async function notifyAdmins(
  input: Omit<NotifyUserInput, "userId">
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { data: admins } = await admin
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .eq("is_active", true);

  await Promise.all(
    (admins ?? []).map((a) =>
      notifyUser({
        userId: a.id as string,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link,
      })
    )
  );
}
