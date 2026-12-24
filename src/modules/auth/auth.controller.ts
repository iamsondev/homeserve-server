import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from "../../utils/jwt";
import * as authService from "./auth.service";
import {
  demoLoginSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
} from "./auth.validation";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);
  const { user, token } = await authService.registerUser(input);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: { user },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const { user, token } = await authService.loginUser(input);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { user },
  });
});

export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  const input = googleLoginSchema.parse(req.body);
  const { user, token } = await authService.loginWithGoogle(input);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(200).json({
    success: true,
    message: "Google login successful",
    data: { user },
  });
});

export const demoLogin = asyncHandler(async (req: Request, res: Response) => {
  const { role } = demoLoginSchema.parse(req.body);
  const { user, token } = await authService.loginWithDemoRole(role);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(200).json({
    success: true,
    message: "Demo login successful",
    data: { user },
  });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
