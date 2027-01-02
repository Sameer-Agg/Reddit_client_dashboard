import { z } from "zod";

export const accountActivityTypeValues = ["comment", "post"] as const;
export const accountActivityStatusValues = [
  "published",
  "in_progress",
  "removed",
] as const;

export const createAccountActivitySchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  contributorId: z.string().uuid("Select an assigned Reddit account"),
  activityType: z.enum(accountActivityTypeValues).default("comment"),
  subreddit: z
    .string()
    .trim()
    .min(2, "Subreddit is required (e.g. r/saas)")
    .max(120),
  summary: z
    .string()
    .trim()
    .min(3, "Describe what was posted or commented")
    .max(2000),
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
  status: z.enum(accountActivityStatusValues).default("published"),
});
