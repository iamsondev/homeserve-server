import { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export const AUTH_COOKIE_NAME = "accessToken";

export interface JwtPayload {
  sub: string;
  role: string;
}

const DURATION_UNITS_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const MAX_JWT_EXPIRES_MS = 365 * 24 * 60 * 60 * 1000; // 365 days

/**
 * Parses a duration string (e.g. "7d", "12h", "30m", "3600s", or numeric seconds)
 * into milliseconds so JWT expiration and cookie maxAge stay identical.
 */
export const parseDurationToMs = (value: string): number => {
  const trimmed = value.trim();
  let ms: number | null = null;

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    ms = seconds * 1000;
  } else {
    const match = /^(\d+)([smhd])$/.exec(trimmed);
    if (match) {
      const amount = Number(match[1]);
      const unit = match[2];
      ms = amount * DURATION_UNITS_MS[unit];
    }
  }

  if (ms === null || !Number.isSafeInteger(ms) || ms <= 0 || ms > MAX_JWT_EXPIRES_MS) {
    throw new Error(
      `Invalid or unsafe JWT_EXPIRES_IN: "${value}". Use a positive duration up to 365d (e.g. "7d", "24h", "30m", "3600s").`
    );
  }

  return ms;
};

const jwtExpiresInMs = parseDurationToMs(env.JWT_EXPIRES_IN);
const jwtExpiresInSeconds = Math.floor(jwtExpiresInMs / 1000);

export const signAccessToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: jwtExpiresInSeconds,
  });
};

export const verifyAccessToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub || typeof decoded.role !== "string") {
    throw new Error("Invalid token payload");
  }
  return {
    sub: decoded.sub,
    role: decoded.role,
  };
};

export const getAuthCookieOptions = (): CookieOptions => {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    maxAge: jwtExpiresInMs,
  };
};

export const getClearAuthCookieOptions = (): CookieOptions => {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
};
