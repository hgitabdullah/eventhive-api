import express, { type Application, type Request, type Response } from "express";
import cors from "cors";
import { auth_route } from "./modules/auth/auth.route";
import { event_route } from "./modules/event/event.route";
import { booking_route } from "./modules/booking/booking.route";
import error_handler from "./middleware/error.middleware";

const app: Application = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "EventHive API is running" });
});

app.use("/api/v1/auth", auth_route);
app.use("/api/v1/events", event_route);
app.use("/api/v1/bookings", booking_route);

// Unknown routes
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(error_handler);

export default app;
