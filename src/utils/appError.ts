export type TFieldError = {
  field: string;
  message: string;
};

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: TFieldError[] | undefined,
  ) {
    super(message);

    this.name = "AppError";

    Error.captureStackTrace(this, this.constructor);
  }
}



