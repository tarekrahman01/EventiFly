import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";

const auth = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: "Authorization token is required",
        });
      }

      const token =
        req.cookies?.token ||
        (authHeader?.startsWith("Bearer ")
          ? authHeader.slice(7).trim()
          : authHeader?.trim());

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const decoded = jwt.verify(token, config.jwt_secret);

      if (
        typeof decoded === "string" ||
        !Number.isInteger(decoded.id) ||
        !["attendee", "organizer"].includes(decoded.role as string)
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid token payload",
        });
      }

      req.user = {
        id: decoded.id as number,
        role: decoded.role as "attendee" | "organizer",
      };

      if (roles.length > 0 && !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden",
        });
      }

      next();
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token",
        });
      }

      next(error);
    }
  };
};

export default auth;
