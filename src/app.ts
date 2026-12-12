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
  optionSuccessStatus: 200,
};
app.use(cookieParser())
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));


app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoutes);


app.use(errorMiddleware);
app.get("/", (req: Request, res: Response) => {
  //   console.log(req);
  //   res.send("This is root route");
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "PH",
  });
});

export default app;
