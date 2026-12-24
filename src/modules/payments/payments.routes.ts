import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import * as paymentsController from "./payments.controller";

const router = Router();

router.post(
  "/initiate",
  authenticate,
  authorize("CUSTOMER"),
  paymentsController.initiatePayment
);
router.post(
  "/stripe/verify",
  authenticate,
  authorize("CUSTOMER"),
  paymentsController.verifyStripeSession
);
router.get(
  "/my",
  authenticate,
  authorize("CUSTOMER"),
  paymentsController.listMyPayments
);
router.get(
  "/",
  authenticate,
  authorize("ADMIN"),
  paymentsController.listAllPayments
);

export default router;
