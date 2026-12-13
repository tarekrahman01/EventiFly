import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError";

const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  }

  if (err instanceof SyntaxError && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON body";
  }

  const pgError = err as Error & {
    code?: string;
    constraint?: string;
  };

  if (pgError.code === "23505") {
    statusCode = 409;
    message =
      pgError.constraint === "users_email_key"
        ? "Email already registered"
        : "Duplicate value already exists";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

export default errorMiddleware;








