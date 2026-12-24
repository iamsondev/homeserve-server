import { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File too large (max 4 MB)"
        : "Invalid file upload";
    res.status(400).json({
      success: false,
      message,
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (env.NODE_ENV !== "production") {
    console.error("Unhandled error:", err);
  } else {
    console.error("Unhandled error:", err instanceof Error ? err.message : "Unknown error");
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
