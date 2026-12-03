import { z } from "zod";

const date_field = z
  .string({ error: "Date is required" })
  .refine((value) => !Number.isNaN(Date.parse(value)), "Must be a valid date")
  .transform((value) => new Date(value));

const event_fields = {
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required"),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(1, "Description is required"),
  category: z
    .string({ error: "Category is required" })
    .trim()
    .min(1, "Category is required"),
  date: date_field,
  location: z
    .string({ error: "Location is required" })
    .trim()
    .min(1, "Location is required"),
  total_seats: z
    .number({ error: "Total seats must be a number" })
    .int("Total seats must be a whole number")
    .min(1, "Total seats must be greater than 0")
    .max(1000000, "Total seats is too large"),
  price: z
    .number({ error: "Price must be a number" })
    .min(0, "Price must be 0 or greater")
    .max(99999999.99, "Price is too large"),
};

export const create_event_schema = z.object(event_fields);

export const update_event_schema = z
  .object(event_fields)
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field is required to update",
  });

export type CreateEventInput = z.infer<typeof create_event_schema>;
export type UpdateEventInput = z.infer<typeof update_event_schema>;
