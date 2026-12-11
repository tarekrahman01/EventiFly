import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import config from "../../config/env";
import type { IUser, ILogin, IAuthUser } from "./auth.interface";
import { AppError } from "../../utils/app-error";

const signupUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role = "attendee" } = payload;

  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email],
  );

  if (existingUser.rowCount) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query<IAuthUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password } = payload;

  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [email],
  );

  if (result.rowCount === 0) {
    throw new AppError(401, "Invalid email or password");
  }

  const user = result.rows[0];

  const isPasswordMatched = await bcrypt.compare(password, user.password);

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    config.jwt_secret,
    {
      expiresIn: "7d",
    },
  );

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  return {
    token,
    user: safeUser,
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
