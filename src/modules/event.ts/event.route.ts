import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const router = Router();
router.post("/", eventController.createEvent);
router.get("/", eventController.getAllEvents);

export const eventRoute = router;
