import type { Response } from "express";

type SuccessResponse<T> = {
  status_code: number;
  message: string;
  data: T;
};

const send_response = <T>(res: Response, payload: SuccessResponse<T>) => {
  res.status(payload.status_code).json({
    success: true,
    message: payload.message,
    data: payload.data,
  });
};

export default send_response;
