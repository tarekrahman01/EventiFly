import { USER_ROLE } from "../types/index";

type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: UserRole;
      };
    }
  }
}
export {};



