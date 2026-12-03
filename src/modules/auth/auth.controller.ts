import type { Request, Response } from "express";
import { auth_service } from "./auth.service";
import { login_schema, signup_schema } from "./auth.validation";
import { validate } from "../../utils/validate";
import send_response from "../../utils/send_response";

const signup = async (req: Request, res: Response) => {
  const payload = validate(signup_schema, req.body);
  const user = await auth_service.signup_user(payload);

  send_response(res, { status_code: 201, message: "User registered successfully", data: user });
};

const login = async (req: Request, res: Response) => {
  const payload = validate(login_schema, req.body);
  const result = await auth_service.login_user(payload);

  send_response(res, { status_code: 200, message: "Login successful", data: result });
};

export const auth_controller = {
  signup,
  login,
};
