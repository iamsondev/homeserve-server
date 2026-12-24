import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { asyncHandler } from "../../utils/asyncHandler";
import * as usersService from "./users.service";
import {
  listUsersQuerySchema,
  updateUserBlockSchema,
  updateUserRoleSchema,
  userIdParamSchema,
} from "./users.validation";

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const query = listUsersQuerySchema.parse(req.query);
  const result = await usersService.listUsers(query);

  res.status(200).json({
    success: true,
    data: result.users,
    meta: result.meta,
  });
});

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = userIdParamSchema.parse(req.params);
  const user = await usersService.getUserById(id);

  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const { id } = userIdParamSchema.parse(req.params);
  const { role } = updateUserRoleSchema.parse(req.body);
  const user = await usersService.updateUserRole(id, role, req.user!.id);

  res.status(200).json({
    success: true,
    message: "User role updated",
    data: { user },
  });
});

export const updateUserBlockStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = userIdParamSchema.parse(req.params);
  const { isBlocked } = updateUserBlockSchema.parse(req.body);
  const user = await usersService.updateUserBlockStatus(id, isBlocked, req.user!.id);

  res.status(200).json({
    success: true,
    message: isBlocked ? "User blocked" : "User unblocked",
    data: { user },
  });
});

export const uploadMyAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError("Image file is required", 400);
  }

  const user = await usersService.uploadMyAvatar(req.user!.id, req.file.buffer);

  res.status(200).json({
    success: true,
    message: "Profile picture updated",
    data: { user },
  });
});

export const removeMyAvatar = asyncHandler(async (req: Request, res: Response) => {
  const user = await usersService.removeMyAvatar(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Profile picture removed",
    data: { user },
  });
});
