import Database from "better-sqlite3";
export type Db = Database.Database;

export function createDb(file: string): Db {
  const db = new Database(file);
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user');
    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, venue TEXT NOT NULL,
      category TEXT NOT NULL, startsAt TEXT NOT NULL, priceCents INTEGER NOT NULL, seats INTEGER NOT NULL CHECK(seats >= 0),
      deleted INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id),
      eventId INTEGER NOT NULL REFERENCES events(id), tickets INTEGER NOT NULL, totalCents INTEGER NOT NULL,
      bookedAt TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'confirmed');`);
  return db;
}
