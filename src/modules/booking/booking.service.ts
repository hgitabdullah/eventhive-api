import { pool } from "../../config/db";
import AppError from "../../utils/app_error";
import type { CreateBookingInput } from "./booking.validation";

const create_booking = async (
  payload: CreateBookingInput,
  attendee_id: number,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event_result = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [payload.event_id],
    );
    const event = event_result.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id === attendee_id)
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events",
      );
    if (new Date(event.date).getTime() <= Date.now())
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already started",
      );
    if (event.available_seats < payload.tickets_booked)
      throw new AppError(400, "Insufficient available seats for this event");

    await client.query(
      "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2",
      [payload.tickets_booked, payload.event_id],
    );
    // Let PostgreSQL multiply NUMERIC values to preserve exact currency precision.
    const booking_result = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4 * $3, 'confirmed') RETURNING *`,
      [payload.event_id, attendee_id, payload.tickets_booked, event.price],
    );
    await client.query("COMMIT");
    return booking_result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const get_user_bookings = async (attendee_id: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            json_build_object('id', e.id, 'title', e.title, 'date', e.date, 'location', e.location) AS event
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1 ORDER BY b.created_at DESC`,
    [attendee_id],
  );
  return result.rows;
};

const cancel_booking = async (booking_id: number, attendee_id: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [booking_id],
    );
    const booking = result.rows[0];
    if (!booking) throw new AppError(404, "Booking not found");
    if (booking.attendee_id !== attendee_id)
      throw new AppError(
        403,
        "Forbidden: this booking belongs to another user",
      );
    if (booking.status === "cancelled")
      throw new AppError(409, "Booking is already cancelled");

    const event_result = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    const event = event_result.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (new Date(event.date).getTime() <= Date.now())
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started",
      );

    const updated = await client.query(
      "UPDATE bookings SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *",
      [booking_id],
    );
    await client.query(
      "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
      [booking.tickets_booked, booking.event_id],
    );
    await client.query("COMMIT");
    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const booking_service = {
  create_booking,
  get_user_bookings,
  cancel_booking,
};
