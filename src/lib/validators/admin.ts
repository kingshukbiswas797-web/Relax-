import { AdminRole } from "@prisma/client";
import { z } from "zod";
import { emailSchema, sanitizedString } from "@/lib/validators/common";

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
});

export const adminPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const createAdminUserSchema = z.object({
  name: sanitizedString({ min: 2, max: 100 }),
  email: emailSchema,
  password: adminPasswordSchema,
  role: z.nativeEnum(AdminRole).default(AdminRole.STAFF),
  isActive: z.boolean().default(true),
});

export const updateAdminUserSchema = z
  .object({
    name: sanitizedString({ min: 2, max: 100 }).optional(),
    email: emailSchema.optional(),
    password: adminPasswordSchema.optional(),
    role: z.nativeEnum(AdminRole).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided for update"
  );
