
import type {
  Request,
  Response,
  NextFunction
} from "express";

import { AppError } from "../utils/app-error";

const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = "Internal Server Error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  }

  // PostgreSQL duplicate key error
  if ((err as NodeJS.ErrnoException & { code?: string }).code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  }

  res.status(statusCode).json({
    success: false,
    message
  });
};

export default errorMiddleware;
