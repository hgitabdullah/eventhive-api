import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import { booking_controller } from "./booking.controller";

const router = Router();
router.post("/", auth(), booking_controller.create_booking);
router.get("/", auth(), booking_controller.get_user_bookings);
router.patch("/:id/cancel", auth(), booking_controller.cancel_booking);

export const booking_route = router;
