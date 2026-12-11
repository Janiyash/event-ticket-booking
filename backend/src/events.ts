import { Router } from "express";
import type { Db } from "./db.ts";
import { requireAdmin } from "./auth.ts";
import { check, isCount } from "./http.ts";

const toJson = ({ priceCents, deleted, ...e }: any) => ({ ...e, price: priceCents / 100 });

export function findEvent(db: Db, id: unknown): any {
  const e = db.prepare("SELECT * FROM events WHERE id=? AND deleted=0").get(Number(id));
  check(e, 404, "Event not found");
  return e;
}

/** Validates a complete event and converts it to its stored form. */
function toRow(db: Db, input: any, id = 0) {
  const row: any = {};
  for (const k of ["code", "name", "venue", "category"]) {
    check(typeof input[k] === "string" && input[k].trim(), 400, `${k} is required`);
    row[k] = input[k].trim();
  }
  // An explicit time zone avoids server-locale surprises.
  check(/T.+(Z|[+-]\d\d:\d\d)$/.test(input.startsAt) && !isNaN(Date.parse(input.startsAt)), 400, "startsAt must be ISO 8601 with a time zone");
  check(Number.isFinite(input.price) && input.price >= 0, 400, "price must be a number, 0 or more");
  check(isCount(input.seats, 0), 400, "seats must be a whole number, 0 or more");
  // Codes of deleted events stay reserved so booking history remains unambiguous.
  check(!db.prepare("SELECT 1 FROM events WHERE code=? AND id<>?").get(row.code, id), 409, `Event code ${row.code} already exists`);
  return { ...row, startsAt: new Date(input.startsAt).toISOString(), priceCents: Math.round(input.price * 100), seats: input.seats };
}

export function eventRoutes(db: Db, now: () => Date) {
  const r = Router();
  const search = (q: Record<string, unknown>) => {
    const where = ["deleted=0", "startsAt > ?"];
    const args: unknown[] = [now().toISOString()];
    const filter = (key: string, sql: string, map: (v: string) => unknown = (v) => v) => {
      if (typeof q[key] !== "string" || q[key] === "") return;
      const value = map(q[key] as string);
      check(!Number.isNaN(value), 400, `Invalid ${key}`);
      where.push(sql); args.push(value);
    };
    filter("name", "instr(lower(name), lower(?)) > 0");
    filter("venue", "instr(lower(venue), lower(?)) > 0");
    filter("category", "lower(category) = lower(?)");
    filter("from", "substr(startsAt,1,10) >= ?");
    filter("to", "substr(startsAt,1,10) <= ?");
    filter("minPrice", "priceCents >= ?", (v) => Number(v) * 100);
    filter("maxPrice", "priceCents <= ?", (v) => Number(v) * 100);
    return db.prepare(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY startsAt`).all(...args).map(toJson);
  };

  r.get("/", (_req, res) => { res.json(search({})); });
  r.get("/search", (req, res) => { res.json(search(req.query)); });
  r.post("/", requireAdmin, (req, res) => {
    const row = toRow(db, req.body ?? {});
    const { lastInsertRowid } = db.prepare(`INSERT INTO events(code,name,venue,category,startsAt,priceCents,seats)
      VALUES(@code,@name,@venue,@category,@startsAt,@priceCents,@seats)`).run(row);
    res.status(201).json(toJson(findEvent(db, lastInsertRowid)));
  });
  r.put("/:id", requireAdmin, (req, res) => {
    const old = findEvent(db, req.params.id);
    const row = toRow(db, { ...toJson(old), ...req.body }, old.id);
    db.prepare(`UPDATE events SET code=@code,name=@name,venue=@venue,category=@category,startsAt=@startsAt,
      priceCents=@priceCents,seats=@seats WHERE id=@id`).run({ ...row, id: old.id });
    res.json(toJson(findEvent(db, old.id)));
  });
  r.delete("/:id", requireAdmin, (req, res) => {
    const { id } = findEvent(db, req.params.id);
    db.transaction(() => {
      db.prepare("UPDATE events SET deleted=1 WHERE id=?").run(id);
      db.prepare("UPDATE bookings SET status='cancelled' WHERE eventId=?").run(id);
    })();
    res.status(204).end();
  });
  r.post("/:id/add-seats", requireAdmin, (req, res) => {
    const { id } = findEvent(db, req.params.id);
    check(isCount(req.body?.seats), 400, "seats must be a whole number of at least 1");
    db.prepare("UPDATE events SET seats = seats + ? WHERE id=?").run(req.body.seats, id);
    res.json(toJson(findEvent(db, id)));
  });
  return r;
}
