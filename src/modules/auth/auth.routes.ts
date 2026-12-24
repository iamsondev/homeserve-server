import { Router } from "express";
import { authenticate } from "../../middlewares/auth";
import * as authController from "./auth.controller";

const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/google", authController.googleLogin);
router.post("/demo-login", authController.demoLogin);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.getMe);

export default router;
