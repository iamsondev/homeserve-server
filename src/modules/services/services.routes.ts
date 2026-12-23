import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import * as servicesController from "./services.controller";

const router = Router();

router.get("/", servicesController.listPublicServices);
router.get(
  "/my",
  authenticate,
  authorize("SERVICE_PROVIDER"),
  servicesController.listMyServices
);
router.get("/:id", servicesController.getServiceById);

router.post(
  "/",
  authenticate,
  authorize("SERVICE_PROVIDER"),
  servicesController.createService
);
router.patch(
  "/:id",
  authenticate,
  authorize("SERVICE_PROVIDER"),
  servicesController.updateService
);
router.delete(
  "/:id",
  authenticate,
  authorize("SERVICE_PROVIDER"),
  servicesController.deleteService
);

export default router;
