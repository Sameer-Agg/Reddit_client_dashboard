import { z } from "zod";

export const orderSourceValues = ["telegram", "bhw", "other"] as const;
export const paymentStatusValues = [
  "pending",
  "paid",
  "refunded",
  "cancelled",
] as const;

export const createPackageSchema = z.object({
  name: z.string().trim().min(2, "Plan name must be at least 2 characters").max(80),
  postQuota: z.coerce.number().int().min(0, "Post quota must be 0 or more"),
  commentQuota: z.coerce.number().int().min(0, "Comment quota must be 0 or more"),
  priceDollars: z.coerce.number().min(0, "Price must be 0 or more"),
});

export const togglePackageActiveSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export const updatePackageSchema = createPackageSchema.extend({
  id: z.string().uuid("Invalid package ID"),
});

export const updateProjectPlanSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  packageId: z.string().uuid("Select a plan"),
  postQuota: z.coerce.number().int().min(0, "Post quota must be 0 or more"),
  commentQuota: z.coerce.number().int().min(0, "Comment quota must be 0 or more"),
});

export const createOrderWithProjectSchema = z.object({
  clientId: z.string().uuid("Select a client"),
  packageId: z.string().uuid("Select a package"),
  source: z.enum(orderSourceValues).default("telegram"),
  paymentStatus: z.enum(paymentStatusValues).default("paid"),
  brandName: z.string().trim().min(2, "Brand name is required").max(120),
  goals: z.string().trim().max(2000).optional().or(z.literal("")),
  targetSubreddits: z.string().trim().optional().or(z.literal("")),
  keywords: z.string().trim().optional().or(z.literal("")),
  dosAndDonts: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const updateOrderPaymentSchema = z.object({
  orderId: z.string().uuid(),
  paymentStatus: z.enum(paymentStatusValues),
});

export function splitCommaList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
