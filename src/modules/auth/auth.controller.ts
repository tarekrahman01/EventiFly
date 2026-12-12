import type { Request, Response } from "express";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
  const result = await authService.signupUserIntoDB(req.body);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result,
  });
};

const login = async (req: Request, res: Response) => {
  const result = await authService.loginUserIntoDB(req.body);

  res.cookie("token", result.token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    domain: "localhost",
  });
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const authController = {
  signup,
  login,
};
