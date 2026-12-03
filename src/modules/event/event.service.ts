import { pool } from "../../config/db";
import AppError from "../../utils/app_error";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

const create_event = async (
  payload: CreateEventInput,
  organizer_id: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  // available_seats starts equal to total_seats ($6 used twice)
  const result = await pool.query(
    `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    ],
  );

  return result.rows[0];
};

const get_all_events = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT * FROM events ORDER BY created_at DESC`,
  );
  return result.rows;
};

const get_single_event = async (event_id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [event_id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  const {
    organizer_name,
    organizer_email,
    created_at,
    updated_at,
    ...event_data
  } = row;

  return {
    ...event_data,
    organizer: {
      id: row.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
    created_at,
    updated_at,
  };
};

const update_event = async (
  event_id: number,
  payload: UpdateEventInput,
  user_id: number,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the event row so seat numbers stay correct while we update
    const event_result = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [event_id],
    );
    const event = event_result.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== user_id) {
      throw new AppError(403, "Forbidden: you can only update your own events");
    }

    // Only keep the fields that were sent
    const update_data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined) {
        update_data[key] = value;
      }
    }

    if (payload.total_seats !== undefined) {
      const sold_result = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
        [event_id],
      );
      const sold_tickets: number = sold_result.rows[0].sold;
      const new_available_seats = payload.total_seats - sold_tickets;

      if (new_available_seats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than tickets already sold (${sold_tickets})`,
        );
      }
      update_data.available_seats = new_available_seats;
    }

    // Build "title = $1, price = $2, ..." from the provided fields.
    // Column names come from the zod schema (not raw user input); values stay parameterized.
    const keys = Object.keys(update_data);
    const values = Object.values(update_data);
    const set_clause = keys
      .map((key, index) => `${key} = $${index + 1}`)
      .join(", ");

    const updated_result = await client.query(
      `UPDATE events SET ${set_clause}, updated_at = NOW()
       WHERE id = $${keys.length + 1}
       RETURNING *`,
      [...values, event_id],
    );

    await client.query("COMMIT");
    return updated_result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const delete_event = async (event_id: number, user_id: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event_result = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [event_id],
    );
    const event = event_result.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id !== user_id)
      throw new AppError(403, "Forbidden: you can only delete your own events");

    const booking_result = await client.query(
      `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [event_id],
    );
    if (booking_result.rowCount)
      throw new AppError(
        400,
        "Cannot delete an event that has confirmed bookings",
      );

    // Cancelled bookings are removed automatically (ON DELETE CASCADE).
    await client.query(`DELETE FROM events WHERE id = $1`, [event_id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const event_service = {
  create_event,
  get_all_events,
  get_single_event,
  update_event,
  delete_event,
};
