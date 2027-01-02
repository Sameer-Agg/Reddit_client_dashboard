import { z } from "zod";

export const taskTypeValues = ["comment_idea", "post_idea", "general_task"] as const;
export const taskStatusValues = [
  "submitted",
  "in_progress",
  "completed",
  "needs_info",
  "removed",
] as const;

export const ALLOWED_TASK_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const MAX_TASK_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function getTaskFileExt(mime: string): string {
  switch (mime) {
    case "application/pdf":
      return "pdf";
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

export const createTaskUploadSchema = z.object({
  projectId: z.string().uuid("Invalid campaign ID"),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_TASK_MIME_TYPES, {
    message: "Only PDF, PNG, JPEG, or WebP files are allowed.",
  }),
  fileSize: z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_TASK_FILE_BYTES, "File must be 10 MB or smaller."),
});

export const createClientTaskSchema = z.object({
  projectId: z.string().uuid("Select a campaign"),
  taskType: z.enum(taskTypeValues).default("comment_idea"),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(160, "Title is too long"),
  subreddit: z.string().trim().max(160).optional().or(z.literal("")),
  details: z
    .string()
    .trim()
    .max(4000, "Details must be under 4000 characters")
    .optional()
    .or(z.literal("")),
  attachmentPath: z.string().trim().max(400).optional().or(z.literal("")),
  attachmentName: z.string().trim().max(200).optional().or(z.literal("")),
});

export const updateAdminTaskProgressSchema = z.object({
  taskId: z.string().uuid("Invalid task ID"),
  status: z.enum(taskStatusValues),
  contributorId: z.string().uuid().optional().or(z.literal("")),
  adminNote: z.string().trim().max(2000).optional().or(z.literal("")),
  liveUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => !v || /^https?:\/\/.+/i.test(v),
      "Live URL must start with http:// or https://"
    ),
});

export const createAdminTaskSchema = z.object({
  projectId: z.string().uuid("Select a client"),
  taskType: z.enum(taskTypeValues).default("comment_idea"),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(160, "Title is too long"),
  subreddit: z.string().trim().max(160).optional().or(z.literal("")),
  contributorId: z.string().uuid().optional().or(z.literal("")),
  status: z.enum(taskStatusValues).default("completed"),
  adminNote: z.string().trim().max(2000).optional().or(z.literal("")),
  liveUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => !v || /^https?:\/\/.+/i.test(v),
      "Live URL must start with http:// or https://"
    ),
});
