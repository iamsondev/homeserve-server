import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";
import { AppError } from "./AppError";

const ensureCloudinaryConfigured = (): void => {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new AppError("Cloudinary image upload is not configured", 503);
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: env.CLOUDINARY_API_KEY.trim(),
    api_secret: env.CLOUDINARY_API_SECRET.trim(),
  });
};

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

export const uploadImageBuffer = (
  buffer: Buffer,
  folder: string
): Promise<CloudinaryUploadResult> => {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          const errObj = error as
            | {
                name?: unknown;
                message?: unknown;
                http_code?: unknown;
                error?: { message?: unknown };
                response?: { statusCode?: unknown };
              }
            | undefined;
          const nestedMessage =
            typeof errObj?.error?.message === "string"
              ? errObj.error.message
              : undefined;
          console.error("Cloudinary upload failed:", {
            name: typeof errObj?.name === "string" ? errObj.name : "UnknownError",
            message:
              typeof errObj?.message === "string"
                ? errObj.message
                : "No result returned from Cloudinary",
            httpCode:
              typeof errObj?.http_code === "number" ? errObj.http_code : undefined,
            responseStatus:
              typeof errObj?.response?.statusCode === "number"
                ? errObj.response.statusCode
                : undefined,
            nestedMessage,
          });
          reject(new AppError("Failed to upload image to Cloudinary", 502));
          return;
        }
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteCloudinaryAsset = async (
  publicId: string | null | undefined
): Promise<void> => {
  if (!publicId) {
    return;
  }

  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (err) {
    console.error("Failed to delete Cloudinary asset:", err);
  }
};
