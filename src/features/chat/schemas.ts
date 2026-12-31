import { z } from "zod";

export const ALLOWED_CHAT_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_CHAT_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export const sendMessageSchema = z
  .object({
    projectId: z.string().uuid(),
    body: z.string().trim().max(4000, "Message is too long").default(""),
    attachmentPath: z.string().trim().max(300).optional().or(z.literal("")),
  })
  .refine(
    (data) => data.body.length > 0 || Boolean(data.attachmentPath),
    "Message or attachment is required."
  );

export const createChatUploadSchema = z.object({
  projectId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_CHAT_MIME_TYPES, {
    message: "Only PNG, JPEG, WebP, or PDF files are allowed.",
  }),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(MAX_CHAT_ATTACHMENT_BYTES, "File size must be 5 MB or less."),
});

export function getExtensionForMime(mime: (typeof ALLOWED_CHAT_MIME_TYPES)[number]): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
  }
}
