import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();

router.post("/", auth(), bookingController.createBooking);
router.get("/", auth(), bookingController.getUserBookings);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoutes = router;


