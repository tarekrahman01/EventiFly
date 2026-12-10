import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import type { Role } from "../types";
import config from "../config/env";
import { pool } from "../config/db";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {

      const token = req.headers.authorization;
      // console.log(result);
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorize access!!",
        });
      }
      const decode = jwt.verify(
        token as string,
        config.jwt_secret,
      ) as JwtPayload;
      // console.log(decode);
      const user = await pool.query(
        `
    SELECT * FROM users WHERE email=$1
    `,
        [decode.email],
      );

      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "user not found",
        });
      }

      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(401).json({
          success: false,
          message: "Unauthorize access!!",
        });
      }
      // console.log(user.rows[0]);
      req.user = {
        id: decode.id,
        role: decode.role as Role,
      };
      console.log(req);
    } catch (error) {
      next(error);
    }
  };
};
export default auth;

