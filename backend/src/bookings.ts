import { Router } from "express";
import type { Db } from "./db.ts";
import { findEvent } from "./events.ts";
import { check, isCount } from "./http.ts";

const SELECT = `SELECT b.*, e.name AS eventName, e.venue, e.startsAt FROM bookings b JOIN events e ON e.id=b.eventId`;
const toJson = ({ totalCents, ...b }: any) => ({ ...b, totalPrice: totalCents / 100 });

export function bookingRoutes(db: Db, now: () => Date) {
  const r = Router();
  const get = (id: unknown): any => db.prepare(`${SELECT} WHERE b.id=?`).get(Number(id));
  const started = (startsAt: string) => new Date(startsAt) <= now();

  r.post("/events/:id/book", (req, res) => {
    const tickets = req.body?.tickets;
    // better-sqlite3 transactions are synchronous, so two requests cannot oversell.
    const id = db.transaction(() => {
      const e = findEvent(db, req.params.id);
      check(!started(e.startsAt), 400, "This event has already started");
      check(isCount(tickets), 400, "tickets must be a whole number of at least 1");
      check(tickets <= e.seats, 400, `Only ${e.seats} seats available`);
      db.prepare("UPDATE events SET seats = seats - ? WHERE id=?").run(tickets, e.id);
      return db.prepare("INSERT INTO bookings(userId,eventId,tickets,totalCents,bookedAt) VALUES(?,?,?,?,?)")
        .run(res.locals.user.id, e.id, tickets, e.priceCents * tickets, now().toISOString()).lastInsertRowid;
    })();
    res.status(201).json(toJson(get(id)));
  });
  r.get("/bookings/me", (_req, res) => {
    res.json(db.prepare(`${SELECT} WHERE b.userId=? ORDER BY b.id DESC`).all(res.locals.user.id).map(toJson));
  });
  r.post("/bookings/:id/cancel", (req, res) => {
    db.transaction(() => {
      const b = get(req.params.id);
      check(b, 404, "Booking not found");
      check(b.userId === res.locals.user.id, 403, "You can only cancel your own booking");
      check(b.status === "confirmed", 409, "Booking is already cancelled");
      check(!started(b.startsAt), 400, "This event has already started");
      db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(b.id);
      db.prepare("UPDATE events SET seats = seats + ? WHERE id=?").run(b.tickets, b.eventId);
    })();
    res.json(toJson(get(req.params.id)));
  });
  return r;
}
