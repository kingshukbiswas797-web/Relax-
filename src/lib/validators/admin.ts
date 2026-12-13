import { z } from "zod";
import { sanitizedText } from "./common";

export const ADMIN_ROLES = ["ADMIN", "STAFF"] as const;
export const adminRoleSchema = z.enum(ADMIN_ROLES);

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z.string().min(1, "Password is required").max(200),
});

export const adminUserCreateSchema = z.object({
  name: sanitizedText(2, 100, "Name"),
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
  role: adminRoleSchema.default("STAFF"),
  isActive: z.boolean().default(true),
});

export const adminUserUpdateSchema = z.object({
  name: sanitizedText(2, 100, "Name").optional(),
  email: z.string().trim().toLowerCase().email("Valid email is required").optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200)
    .optional(),
  role: adminRoleSchema.optional(),
  isActive: z.boolean().optional(),
});
