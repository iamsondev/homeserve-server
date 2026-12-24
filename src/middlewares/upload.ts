import multer from "multer";
import { AppError } from "../utils/AppError";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (within Vercel 4.5 MB limit)

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError("Only JPEG, PNG, and WebP images are allowed", 400));
      return;
    }
    cb(null, true);
  },
});

export const uploadSingleImage = upload.single("image");
