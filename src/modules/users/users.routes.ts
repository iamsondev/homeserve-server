import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import * as usersController from "./users.controller";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/", usersController.listUsers);
router.get("/:id", usersController.getUserById);
router.patch("/:id/role", usersController.updateUserRole);
router.patch("/:id/block", usersController.updateUserBlockStatus);

export default router;
