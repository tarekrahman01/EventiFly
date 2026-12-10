import { Router } from "express";
import { userController } from "./user.controller";

const router = Router();
router.post("/signup", userController.signupUser);
router.post("/login", userController.loginUser);
router.post("/refresh-token", userController.generateToken);
export const authRoute = router; 
