import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import * as bookingsController from "./bookings.controller";

const router = Router();

router.use(authenticate);

router.post("/", authorize("CUSTOMER"), bookingsController.createBooking);
router.get("/my", authorize("CUSTOMER"), bookingsController.listMyBookings);
router.get(
  "/provider",
  authorize("SERVICE_PROVIDER"),
  bookingsController.listProviderBookings
);
router.get("/:id", bookingsController.getBookingById);
router.patch("/:id/cancel", bookingsController.cancelBooking);
router.patch(
  "/:id/status",
  authorize("SERVICE_PROVIDER"),
  bookingsController.updateBookingStatus
);

export default router;
