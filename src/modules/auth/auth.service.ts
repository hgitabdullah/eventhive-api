import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import env from "../../config/env";
import AppError from "../../utils/app_error";
import type { LoginInput, SignupInput } from "./auth.validation";

const signup_user = async (payload: SignupInput) => {
  const { name, email, password, role } = payload;

  const existing_user = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [email],
  );
  if (existing_user.rowCount) {
    throw new AppError(409, "Email already registered");
  }

  const hashed_password = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashed_password, role ?? "attendee"],
  );

  return result.rows[0];
};

const login_user = async (payload: LoginInput) => {
  const { email, password } = payload;

  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email,
  ]);
  const user = result.rows[0];

  // Same message for wrong email and wrong password
  const is_password_ok = user
    ? await bcrypt.compare(password, user.password)
    : false;
  if (!user || !is_password_ok) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, env.jwt_secret, {
    expiresIn: env.jwt_expires_in as SignOptions["expiresIn"],
  } as SignOptions);

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const auth_service = {
  signup_user,
  login_user,
};
