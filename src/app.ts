import e from "express";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import cookieParser from "cookie-parser";
import cors from "cors";
import { eventRoute } from "./modules/event/event.route";
import errorMiddleware from "./middleware/error.middleware";
import { authRoute } from "./modules/auth/auth.route";
import { bookingRoutes } from "./modules/booking/booking.route";

const app: Application = express();
const corsOptions = {
  origin: "http://localhost:3000",
  optionsSuccessStatus: 200,
};
app.use(cookieParser());
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoutes);

app.get(["/", "/api/v1"], (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventiFly API is running",
  });
});

app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(errorMiddleware);
export default app;


