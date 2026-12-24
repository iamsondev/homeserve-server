import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { uploadSingleImage } from "../../middlewares/upload";
import * as usersController from "./users.controller";

const router = Router();

router.patch(
  "/me/avatar",
  authenticate,
  authorize("CUSTOMER", "SERVICE_PROVIDER"),
  uploadSingleImage,
  usersController.uploadMyAvatar
);
router.delete(
  "/me/avatar",
  authenticate,
  authorize("CUSTOMER", "SERVICE_PROVIDER"),
  usersController.removeMyAvatar
);

router.use(authenticate, authorize("ADMIN"));

router.get("/", usersController.listUsers);
router.get("/:id", usersController.getUserById);
router.patch("/:id/role", usersController.updateUserRole);
router.patch("/:id/block", usersController.updateUserBlockStatus);

export default router;
