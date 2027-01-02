import { z } from "zod";

export const contributorStatusValues = [
  "active",
  "in_use",
  "paused",
  "suspended",
] as const;

export const brandAccountStatusValues = [
  "active",
  "paused",
  "suspended",
] as const;

export function normalizeRedditUsername(raw: string): string {
  const trimmed = raw.trim().replace(/^\/?u\//i, "");
  return `u/${trimmed}`;
}

export const createContributorSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  contact: z.string().trim().max(160).optional().or(z.literal("")),
  redditUsername: z
    .string()
    .trim()
    .min(3, "Reddit username is required")
    .max(60)
    .transform(normalizeRedditUsername),
  status: z.enum(contributorStatusValues).default("active"),
  accountAgeYears: z.coerce.number().min(0).max(30).optional().nullable(),
  karma: z.coerce.number().int().min(0).max(10_000_000).optional().nullable(),
  niche: z.string().trim().max(120).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const updateContributorStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(contributorStatusValues),
});

export const createBrandAccountSchema = z.object({
  clientId: z.string().uuid("Select a client"),
  redditUsername: z
    .string()
    .trim()
    .min(3, "Reddit username is required")
    .max(60)
    .transform(normalizeRedditUsername),
  status: z.enum(brandAccountStatusValues).default("active"),
});

export const updateBrandAccountStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(brandAccountStatusValues),
});
