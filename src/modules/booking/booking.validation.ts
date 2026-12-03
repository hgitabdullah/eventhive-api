import { z } from "zod";

export const create_booking_schema = z.object({
  event_id: z
    .number({ error: "Event id must be a number" })
    .int()
    .positive()
    .max(2147483647),
  tickets_booked: z
    .number({ error: "Tickets booked must be a number" })
    .int()
    .min(1)
    .max(2147483647),
});

export type CreateBookingInput = z.infer<typeof create_booking_schema>;
