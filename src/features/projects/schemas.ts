import { z } from "zod";

export const projectStatusValues = [
  "active",
  "paused",
  "completed",
  "archived",
] as const;

export const updateProjectStatusSchema = z.object({
  projectId: z.string().uuid(),
  status: z.enum(projectStatusValues),
});

export const assignContributorSchema = z.object({
  projectId: z.string().uuid(),
  contributorId: z.string().uuid("Select a contributor"),
});

export const unassignContributorSchema = z.object({
  assignmentId: z.string().uuid(),
  projectId: z.string().uuid(),
});

export const assignBrandAccountSchema = z.object({
  projectId: z.string().uuid(),
  brandAccountId: z.string().uuid("Select a brand account"),
});

export const unassignBrandAccountSchema = z.object({
  projectId: z.string().uuid(),
  brandAccountId: z.string().uuid(),
});

export const createInternalNoteSchema = z.object({
  projectId: z.string().uuid(),
  body: z.string().trim().min(1, "Note cannot be empty").max(3000),
});
