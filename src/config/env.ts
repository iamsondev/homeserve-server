import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    SERVER_URL: z.string().url("SERVER_URL must be a valid URL").default("http://localhost:5000"),
    CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
    JWT_EXPIRES_IN: z.string().default("7d"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    SSLC_STORE_ID: z.string().optional(),
    SSLC_STORE_PASS: z.string().optional(),
    SSLC_IS_LIVE: z
      .enum(["true", "false"])
      .default("false")
      .transform((val) => val === "true"),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    DEMO_CUSTOMER_EMAIL: z.string().optional(),
    DEMO_CUSTOMER_PASSWORD: z.string().optional(),
    DEMO_PROVIDER_EMAIL: z.string().optional(),
    DEMO_PROVIDER_PASSWORD: z.string().optional(),
    DEMO_ADMIN_EMAIL: z.string().optional(),
    DEMO_ADMIN_PASSWORD: z.string().optional(),
    STRIPE_SECRET_KEY: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (data.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: "custom",
          path: ["JWT_SECRET"],
          message: "JWT_SECRET must be at least 32 characters in production",
        });
      }
      if (data.JWT_SECRET === "replace_with_a_long_random_secret") {
        ctx.addIssue({
          code: "custom",
          path: ["JWT_SECRET"],
          message: "JWT_SECRET cannot use the placeholder value in production",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const invalidKeys = parsed.error.issues.map((issue) => issue.path.join(".") || "unknown");
  console.error(
    `Invalid or missing environment variables: ${Array.from(new Set(invalidKeys)).join(", ")}`
  );
  process.exit(1);
}

export const env = parsed.data;
