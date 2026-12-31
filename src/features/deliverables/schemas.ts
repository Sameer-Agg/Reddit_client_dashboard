import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/sanitize";

export const deliverableTypeValues = ["post", "comment"] as const;
export const publisherTypeValues = ["contributor", "brand_account"] as const;
export const deliverableStatusValues = [
  "queued",
  "drafting",
  "client_review",
  "approved",
  "published",
  "changes_requested",
  "removed",
  "cancelled",
] as const;

export function normalizeSubreddit(raw: string): string {
  const trimmed = raw.trim().replace(/^\/?r\//i, "");
  return `r/${trimmed}`;
}

export const createDeliverableSchema = z.object({
  projectId: z.string().uuid(),
  type: z.enum(deliverableTypeValues),
  subreddit: z
    .string()
    .trim()
    .min(2, "Subreddit is required")
    .max(60)
    .transform(normalizeSubreddit),
  publisherType: z.enum(publisherTypeValues),
  publisherId: z.string().uuid("Select a contributor or brand account"),
  dueDate: z.string().trim().optional().or(z.literal("")),
  draft: z.string().trim().max(10000).optional().or(z.literal("")),
  disclosureText: z.string().trim().max(500).optional().or(z.literal("")),
});

export const updateDeliverableSchema = z.object({
  deliverableId: z.string().uuid(),
  projectId: z.string().uuid(),
  subreddit: z
    .string()
    .trim()
    .min(2, "Subreddit is required")
    .max(60)
    .transform(normalizeSubreddit),
  dueDate: z.string().trim().optional().or(z.literal("")),
  draft: z.string().trim().max(10000).optional().or(z.literal("")),
  disclosureText: z.string().trim().max(500).optional().or(z.literal("")),
  liveUrl: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || isSafeHttpUrl(val), {
      message: "Live URL must start with http:// or https://",
    }),
});

export const updatePublisherSchema = z.object({
  deliverableId: z.string().uuid(),
  projectId: z.string().uuid(),
  publisherType: z.enum(publisherTypeValues),
  publisherId: z.string().uuid("Select a contributor or brand account"),
});

export const transitionDeliverableSchema = z.object({
  deliverableId: z.string().uuid(),
  projectId: z.string().uuid(),
  toStatus: z.enum(deliverableStatusValues),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const clientReviewSchema = z
  .object({
    deliverableId: z.string().uuid(),
    decision: z.enum(["approved", "changes_requested"]),
    note: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .refine(
    (data) =>
      data.decision !== "changes_requested" ||
      (data.note && data.note.trim().length > 0),
    {
      message: "Please provide feedback explaining the requested changes.",
      path: ["note"],
    }
  );
