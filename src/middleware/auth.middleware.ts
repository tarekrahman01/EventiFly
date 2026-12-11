import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import type { Role } from "../types";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : authHeader;

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorize access!!",
        });
      }

      const decode = jwt.verify(token, config.jwt_secret) as JwtPayload;

      const user = await pool.query(
        `
    SELECT * FROM users WHERE id=$1
    `,
        [decode.id],
      );

      if (user.rowCount === 0) {
        return res.status(401).json({
          success: false,
          message: "Unauthorize access!!",
        });
      }

      // if (!user.rows[0].is_active) {
      //   return res.status(403).json({
      //     success: false,
      //     message: "Forbidden!!",
      //   });
      // }

      //roles = [attendee, organizer]
      //user.role = organizer
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden!!",
        });
      }

      req.user = decode;
      next();
    } catch (error) {
      // expired / malformed / invalid token -> 401
      if (error instanceof jwt.JsonWebTokenError) {
        return res.status(401).json({
          success: false,
          message: "Unauthorize access!!",
        });
      }
      next(error);
    }
  };
};
export default auth;
