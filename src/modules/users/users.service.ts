import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { ListUsersQuery } from "./users.validation";

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  authProvider: true,
  isBlocked: true,
  phone: true,
  address: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const listUsers = async (query: ListUsersQuery) => {
  const { page, limit, search, role, isBlocked } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(typeof isBlocked === "boolean" ? { isBlocked } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: safeUserSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUserById = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const updateUserRole = async (
  targetUserId: string,
  newRole: Role,
  actorUserId: string
) => {
  if (targetUserId === actorUserId) {
    throw new AppError("You cannot change your own role", 400);
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, isBlocked: true },
  });

  if (!target) {
    throw new AppError("User not found", 404);
  }

  if (target.role === "ADMIN" && newRole !== "ADMIN" && !target.isBlocked) {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", isBlocked: false },
    });
    if (activeAdmins <= 1) {
      throw new AppError("Cannot demote the last active admin", 400);
    }
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { role: newRole },
    select: safeUserSelect,
  });
};

export const updateUserBlockStatus = async (
  targetUserId: string,
  isBlocked: boolean,
  actorUserId: string
) => {
  if (targetUserId === actorUserId && isBlocked) {
    throw new AppError("You cannot block your own account", 400);
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, isBlocked: true },
  });

  if (!target) {
    throw new AppError("User not found", 404);
  }

  if (isBlocked && target.role === "ADMIN" && !target.isBlocked) {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", isBlocked: false },
    });
    if (activeAdmins <= 1) {
      throw new AppError("Cannot block the last active admin", 400);
    }
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { isBlocked },
    select: safeUserSelect,
  });
};
