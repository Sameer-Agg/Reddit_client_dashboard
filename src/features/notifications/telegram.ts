/**
 * Optional Telegram Bot alert sender.
 * No-ops gracefully when TELEGRAM_BOT_TOKEN is not configured.
 */
export async function sendTelegramAlert(params: {
  chatIdOrHandle: string | null | undefined;
  text: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !params.chatIdOrHandle) {
    return { sent: false, reason: "not_configured" };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: params.chatIdOrHandle,
          text: params.text,
          disable_web_page_preview: true,
        }),
      }
    );
    return { sent: res.ok };
  } catch {
    return { sent: false, reason: "network_error" };
  }
}
