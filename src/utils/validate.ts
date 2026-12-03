import { z } from "zod";
import AppError from "./app_error";

// Parse data with a zod schema. Throws a 400 AppError with field errors on failure.
export const validate = <T extends z.ZodType>(schema: T, data: unknown): z.infer<T> => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    throw new AppError(400, "Validation Error", errors);
  }
  return result.data;
};

// Validate a route :id param (positive integer that fits in a Postgres INT).
export const parse_id = (value: unknown): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    throw new AppError(400, "Invalid id", [{ field: "id", message: "Must be a positive integer" }]);
  }
  return id;
};
