import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";

import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type { IUser } from "./auth.interface";
import config from "../../config/env";

const signupUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
  INSERT INTO users (name,email,password,role) VALUES
  ($1,$2,$3,COALESCE($4,'attendee')) RETURNING *
    `,
    [name, email, hashPassword, role],
  );
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1    
        `,
    [email],
  );

  if (user.rowCount === 0) {
    throw new Error("Invalid credentials!!");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new Error("Invalid credentials!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: "1h",
  } as SignOptions);

  const refreshToken = jwt.sign(jwtPayload, config.refresh_secret, {
    expiresIn: "10d",
  });

  delete user.rows[0].password;

  return { accessToken, refreshToken, user: user.rows[0] };
};

const generateAccessToken = async (token: string) => {
  if (!token) {
    throw new Error("Unauthorized access!!");
  }
  const decode = jwt.verify(
    token as string,
    config.refresh_secret,
  ) as JwtPayload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE id=$1
    `,
    [decode.id],
  );

  if (user.rowCount === 0) {
    throw new Error("User not found!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: "1h",
  } as SignOptions);

  return { accessToken };
};
export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
  generateAccessToken,
};
