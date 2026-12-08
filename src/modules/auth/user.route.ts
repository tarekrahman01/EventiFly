import { Router } from "express";
import { userController } from "./user.controller";

const router = Router();
router.post("/signup", userController.signupUser);
router.post("/login", userController.loginUser);

export const userRoute = router; 
