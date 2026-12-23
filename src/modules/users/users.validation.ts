import { Role } from "@prisma/client";
import { z } from "zod";

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  role: z.nativeEnum(Role).optional(),
  isBlocked: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().min(1, "User ID is required"),
});

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export const updateUserBlockSchema = z.object({
  isBlocked: z.boolean(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
