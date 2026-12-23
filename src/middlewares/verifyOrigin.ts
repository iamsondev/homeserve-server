import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Validates Origin/Referer on state-changing requests when cookies are used,
 * while exempting server-to-server SSLCommerz gateway callbacks.
 */
export const verifyOrigin = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    next();
    return;
  }

  if (req.path.startsWith("/api/v1/payments/sslcommerz/")) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Allow non-browser clients (e.g., curl/Postman) in non-production
    if (env.NODE_ENV !== "production") {
      next();
      return;
    }
    next(new AppError("Missing Origin header", 403));
    return;
  }

  if (origin !== env.CLIENT_URL) {
    next(new AppError("Invalid request origin", 403));
    return;
  }

  next();
};
