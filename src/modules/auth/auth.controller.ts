import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";
import { AppError, type TFieldError } from "../../utils/appError";

const isEmail = (value: unknown) =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role } = req.body ?? {};

    const errors: TFieldError[] = [];

    if (typeof name !== "string" || !name.trim()) {
      errors.push({ field: "name", message: "Name is required" });
    }

    if (!isEmail(email)) {
      errors.push({ field: "email", message: "A valid email is required" });
    }

    if (typeof password !== "string" || password.length < 6) {
      errors.push({
        field: "password",
        message: "Password must be at least 6 characters",
      });
    }

    if (role !== undefined && role !== "attendee" && role !== "organizer") {
      errors.push({
        field: "role",
        message: "Role must be either attendee or organizer",
      });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await authService.signupUserIntoDB({
      name,
      email,
      password,
      role,
    });

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body ?? {};

    const errors: TFieldError[] = [];

    if (!isEmail(email)) {
      errors.push({ field: "email", message: "A valid email is required" });
    }

    if (typeof password !== "string" || !password) {
      errors.push({ field: "password", message: "Password is required" });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await authService.loginUserIntoDB({ email, password });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signup,
  login,
};







