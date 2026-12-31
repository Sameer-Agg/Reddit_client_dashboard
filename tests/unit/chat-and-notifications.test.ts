import { describe, expect, it } from "vitest";
import {
  ALLOWED_CHAT_MIME_TYPES,
  MAX_CHAT_ATTACHMENT_BYTES,
  createChatUploadSchema,
  sendMessageSchema,
} from "@/features/chat/schemas";
import { sendTelegramAlert } from "@/features/notifications/telegram";

describe("chat schemas & telegram helper", () => {
  it("requires either message body or attachment", () => {
    const projectId = "11111111-1111-4111-8111-111111111111";
    expect(
      sendMessageSchema.safeParse({ projectId, body: "" }).success
    ).toBe(false);
    expect(
      sendMessageSchema.safeParse({ projectId, body: "Hello team!" }).success
    ).toBe(true);
    expect(
      sendMessageSchema.safeParse({
        projectId,
        body: "",
        attachmentPath: `${projectId}/file.png`,
      }).success
    ).toBe(true);
  });

  it("enforces allowed attachment MIME types and 5 MB max size", () => {
    const projectId = "11111111-1111-4111-8111-111111111111";
    expect(ALLOWED_CHAT_MIME_TYPES).toContain("application/pdf");
    expect(
      createChatUploadSchema.safeParse({
        projectId,
        fileName: "brief.pdf",
        mimeType: "application/pdf",
        fileSize: 1024,
      }).success
    ).toBe(true);

    expect(
      createChatUploadSchema.safeParse({
        projectId,
        fileName: "script.exe",
        mimeType: "application/x-msdownload",
        fileSize: 1024,
      }).success
    ).toBe(false);

    expect(
      createChatUploadSchema.safeParse({
        projectId,
        fileName: "huge.png",
        mimeType: "image/png",
        fileSize: MAX_CHAT_ATTACHMENT_BYTES + 1,
      }).success
    ).toBe(false);
  });

  it("no-ops Telegram alert gracefully when token is not configured", async () => {
    const prev = process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_BOT_TOKEN;
    const res = await sendTelegramAlert({
      chatIdOrHandle: "@client",
      text: "Hello",
    });
    expect(res).toEqual({ sent: false, reason: "not_configured" });
    process.env.TELEGRAM_BOT_TOKEN = prev;
  });
});
