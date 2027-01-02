import { z } from "zod";

export const publicOrderStatusValues = ["pending", "paid", "cancelled"] as const;

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(24, "Username must be 24 characters or fewer")
  .regex(
    /^[a-zA-Z0-9_.-]+$/,
    "Username may only contain letters, numbers, _, ., and -"
  );

export const createPublicOrderSchema = z
  .object({
    packageId: z.string().uuid().optional().or(z.literal("")),
    postCount: z.coerce.number().int().min(0).max(500).default(0),
    commentCount: z.coerce.number().int().min(0).max(500).default(0),
    username: usernameSchema,
    customerEmail: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    telegramHandle: z.string().trim().max(64).optional().or(z.literal("")),
    website: z.string().trim().max(240).optional().or(z.literal("")),
    preferredSubreddits: z.string().trim().max(400).optional().or(z.literal("")),
    notes: z.string().trim().max(2000).optional().or(z.literal("")),
    paymentMethod: z.enum(["cryptomus", "telegram"]).default("cryptomus"),
  })
  .refine(
    (data) => Boolean(data.packageId) || data.postCount + data.commentCount > 0,
    {
      message: "Select a plan or add at least 1 post or comment.",
      path: ["postCount"],
    }
  );

export const completeOrderPasswordSchema = z
  .object({
    orderCode: z.string().trim().min(4),
    setupToken: z.string().trim().min(8),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const updatePublicOrderStatusSchema = z.object({
  id: z.string().uuid(),
  paymentStatus: z.enum(publicOrderStatusValues),
});
