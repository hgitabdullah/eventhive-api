import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/app_error";

const error_handler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  // Our own known errors
  if (err instanceof AppError) {
    return res.status(err.status_code).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // Broken JSON in request body
  if (err?.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ success: false, message: "Invalid JSON body" });
  }

  // Postgres unique violation (e.g. duplicate email)
  if (err?.code === "23505") {
    return res
      .status(409)
      .json({ success: false, message: "Resource already exists" });
  }

  // Postgres check / invalid input violations
  if (err?.code === "23514" || err?.code === "22P02" || err?.code === "22003") {
    return res
      .status(400)
      .json({ success: false, message: "Invalid input data" });
  }

  console.error(err);
  return res
    .status(500)
    .json({ success: false, message: "Internal Server Error" });
};

export default error_handler;
