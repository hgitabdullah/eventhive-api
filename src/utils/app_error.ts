export type FieldError = { field: string; message: string };

class AppError extends Error {
  status_code: number;
  errors: FieldError[] | undefined;

  constructor(status_code: number, message: string, errors?: FieldError[]) {
    super(message);
    this.status_code = status_code;
    this.errors = errors;
  }
}

export default AppError;
