import express, { type ErrorRequestHandler } from "express";
import type { Db } from "./db.ts";
import { authRoutes, requireAuth } from "./auth.ts";
import { eventRoutes } from "./events.ts";
import { bookingRoutes } from "./bookings.ts";

export function createApp(db: Db, secret: string, now: () => Date = () => new Date()) {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes(db, secret));
  app.use("/api", requireAuth(secret));
  app.use("/api/events", eventRoutes(db, now));
  app.use("/api", bookingRoutes(db, now));
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? "Something went wrong" : err.message });
  };
  app.use(onError);
  return app;
}
