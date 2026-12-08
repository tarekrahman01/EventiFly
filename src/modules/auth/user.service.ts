import { pool } from "../../config/db";
import type { IUser } from "./user.interface";

const signupUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const result = await pool.query(
    `
  INSERT INTO users (name,email,password,role) VALUES
  ($1,$2,$3,COALESCE($4,'attendee')) RETURNING *
    `,
    [name, email, password, role],
  );
  // console.log(result);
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

  if (user.rows[0].password !== password) {
    throw new Error("Invalid credentials!!");
  }
};

export const userService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
