import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const get_env = (key: string, default_value?: string): string => {
  const value = process.env[key] ?? default_value;
  if (!value?.trim()) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};

const port = Number(get_env("PORT", "5000"));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const env = {
  port,
  database_url: get_env("DATABASE_URL"),
  jwt_secret: get_env("JWT_SECRET"),
  jwt_expires_in: get_env("JWT_EXPIRES_IN", "7d"),
};

export default env;
