import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.ts";
import { createDb, type Db } from "../src/db.ts";

let db: Db, app: ReturnType<typeof createApp>, now: Date, admin: string, user: string, other: string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const event = { code: "E1", name: "Rock Night", venue: "Arena", category: "concert", startsAt: "2030-05-01T18:00:00Z", price: 499.5, seats: 10 };

async function signup(email: string, isAdmin = false) {
  await request(app).post("/api/auth/register").send({ email, password: "secret1234" }).expect(201);
  if (isAdmin) db.prepare("UPDATE users SET role='admin' WHERE email=?").run(email);
  return (await request(app).post("/api/auth/login").send({ email, password: "secret1234" })).body.token as string;
}
const add = (over = {}) => request(app).post("/api/events").set(auth(admin)).send({ ...event, ...over });
const book = (id: number, tickets: unknown, t = user) => request(app).post(`/api/events/${id}/book`).set(auth(t)).send({ tickets });
const seats = async () => (await request(app).get("/api/events").set(auth(user))).body[0].seats;
const cancel = (id: number, t = user) => request(app).post(`/api/bookings/${id}/cancel`).set(auth(t));

beforeEach(async () => {
  db = createDb(":memory:"); // isolated per test; the running app uses a file
  now = new Date("2029-01-01T00:00:00Z");
  app = createApp(db, "test-secret", () => now);
  admin = await signup("a@x.com", true);
  user = await signup("u@x.com");
  other = await signup("o@x.com");
});

test("auth: rejects duplicates, bad input, bad password, missing token", async () => {
  await request(app).post("/api/auth/register").send({ email: "u@x.com", password: "secret1234" }).expect(409);
  await request(app).post("/api/auth/register").send({ email: "bad", password: "1" }).expect(400);
  await request(app).post("/api/auth/login").send({ email: "u@x.com", password: "nope" }).expect(401);
  await request(app).get("/api/events").expect(401);
});

test("events: admin only, unique code on add and update", async () => {
  await request(app).post("/api/events").set(auth(user)).send(event).expect(403);
  await add().expect(201);
  await add().expect(409);
  const b = (await add({ code: "E2" }).expect(201)).body;
  await request(app).put(`/api/events/${b.id}`).set(auth(admin)).send({ code: "E1" }).expect(409);
  await request(app).put(`/api/events/${b.id}`).set(auth(admin)).send({ name: "New" }).expect(200);
  await add({ code: "E3", price: -1 }).expect(400);
  await request(app).delete(`/api/events/${b.id}`).set(auth(admin)).expect(204);
});

test("events: lists upcoming only and searches by every filter", async () => {
  await add();
  await add({ code: "OLD", startsAt: "2020-01-01T00:00:00Z" });
  assert.equal((await request(app).get("/api/events").set(auth(user))).body.length, 1);
  const count = async (q: string) => (await request(app).get(`/api/events/search?${q}`).set(auth(user))).body.length;
  assert.equal(await count("name=rock&venue=are&category=concert&from=2030-05-01&to=2030-05-01&minPrice=400&maxPrice=500"), 1);
  for (const q of ["name=zzz", "venue=zzz", "category=sports", "from=2031-01-01", "to=2029-12-31", "minPrice=500", "maxPrice=100"])
    assert.equal(await count(q), 0, q);
});

test("booking: validates tickets without changing seats, stores total", async () => {
  const { id } = (await add()).body;
  for (const n of [0, -1, 1.5, "2", 11, undefined]) await book(id, n).expect(400);
  assert.equal(await seats(), 10);
  const res = await book(id, 2).expect(201);
  assert.equal(res.body.totalPrice, 999);
  assert.equal(res.body.status, "confirmed");
  assert.equal(await seats(), 8);
});

test("booking: past events are rejected; add-seats is admin only", async () => {
  const { id } = (await add()).body;
  await request(app).post(`/api/events/${id}/add-seats`).set(auth(user)).send({ seats: 5 }).expect(403);
  await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin)).send({ seats: 5 }).expect(200);
  assert.equal(await seats(), 15);
  now = new Date("2031-01-01T00:00:00Z");
  await book(id, 1).expect(400);
});

test("cancel: owner only, once, before start, restores seats", async () => {
  const { id } = (await add()).body;
  const a = (await book(id, 3)).body, b = (await book(id, 1)).body;
  await cancel(a.id, other).expect(403);
  await cancel(a.id).expect(200);
  await cancel(a.id).expect(409);
  assert.equal(await seats(), 9);
  const mine = (await request(app).get("/api/bookings/me").set(auth(user))).body;
  assert.equal(mine.length, 2);
  now = new Date("2031-01-01T00:00:00Z");
  await cancel(b.id).expect(400);
});
