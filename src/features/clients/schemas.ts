import { z } from "zod";

export const createClientSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  telegramHandle: z.string().trim().max(80).optional().or(z.literal("")),
  temporaryPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(128),
  packageId: z.string().uuid("Select a plan").optional().or(z.literal("")),
  customPosts: z.coerce.number().int().min(0).optional().default(0),
  customComments: z.coerce.number().int().min(0).optional().default(0),
  brandName: z.string().trim().max(120).optional().or(z.literal("")),
  contributorIds: z.array(z.string().uuid()).optional().default([]),
});

export const toggleClientStatusSchema = z.object({
  clientId: z.string().uuid("Invalid client ID"),
  isActive: z.boolean(),
});

export const resetClientPasswordSchema = z.object({
  clientId: z.string().uuid("Invalid client ID"),
  temporaryPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(128),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
