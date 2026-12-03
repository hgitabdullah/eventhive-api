import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env";
import AppError from "../utils/app_error";
import type { AuthUser, Role } from "../types";

// auth() -> any logged in user, auth("organizer") -> only organizers
const auth = (...allowed_roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const auth_header = req.headers.authorization;
    if (!auth_header) {
      throw new AppError(401, "Unauthorized: token is missing");
    }

    // Accept both "Bearer <token>" and "<token>"
    const token = auth_header.startsWith("Bearer ")
      ? auth_header.slice(7).trim()
      : auth_header.trim();

    let decoded: AuthUser;
    try {
      decoded = jwt.verify(token, env.jwt_secret) as AuthUser;
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (
      !decoded ||
      !Number.isInteger(decoded.id) ||
      decoded.id <= 0 ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      throw new AppError(401, "Unauthorized: invalid token payload");
    }

    if (allowed_roles.length && !allowed_roles.includes(decoded.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  };
};

export default auth;
