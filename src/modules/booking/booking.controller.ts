import type { Request, Response } from "express";
import { booking_service } from "./booking.service";
import { create_booking_schema } from "./booking.validation";
import { parse_id, validate } from "../../utils/validate";
import send_response from "../../utils/send_response";

const create_booking = async (req: Request, res: Response) => {
  const payload = validate(create_booking_schema, req.body);
  const booking = await booking_service.create_booking(payload, req.user!.id);
  send_response(res, {
    status_code: 201,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const get_user_bookings = async (req: Request, res: Response) => {
  const bookings = await booking_service.get_user_bookings(req.user!.id);
  send_response(res, {
    status_code: 200,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancel_booking = async (req: Request, res: Response) => {
  const booking = await booking_service.cancel_booking(
    parse_id(req.params.id),
    req.user!.id,
  );
  send_response(res, {
    status_code: 200,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const booking_controller = {
  create_booking,
  get_user_bookings,
  cancel_booking,
};
