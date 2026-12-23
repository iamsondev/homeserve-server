import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import * as dashboardController from "./dashboard.controller";

const router = Router();

router.use(authenticate);

router.get(
  "/customer",
  authorize("CUSTOMER"),
  dashboardController.getCustomerDashboard
);
router.get(
  "/provider",
  authorize("SERVICE_PROVIDER"),
  dashboardController.getProviderDashboard
);
router.get(
  "/admin",
  authorize("ADMIN"),
  dashboardController.getAdminDashboard
);

export default router;
