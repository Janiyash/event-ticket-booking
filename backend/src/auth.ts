import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Db } from "./db.ts";
import { check } from "./http.ts";

export function authRoutes(db: Db, secret: string) {
  const r = Router();
  r.post("/register", (req, res) => {
    const { email, password } = req.body ?? {};
    check(typeof email === "string" && /^\S+@\S+\.\S+$/.test(email), 400, "A valid email is required");
    check(typeof password === "string" && password.length >= 8, 400, "Password must be at least 8 characters");
    const mail = email.toLowerCase();
    check(!db.prepare("SELECT 1 FROM users WHERE email=?").get(mail), 409, "Email already registered");
    db.prepare("INSERT INTO users(email,password) VALUES(?,?)").run(mail, bcrypt.hashSync(password, 10));
    res.status(201).json({ email: mail });
  });
  r.post("/login", (req, res) => {
    const { email, password } = req.body ?? {};
    const u: any = db.prepare("SELECT * FROM users WHERE email=?").get(String(email).toLowerCase());
    check(u && bcrypt.compareSync(String(password), u.password), 401, "Invalid email or password");
    res.json({ token: jwt.sign({ id: u.id, role: u.role }, secret, { expiresIn: "8h" }), role: u.role });
  });
  return r;
}

export const requireAuth = (secret: string): RequestHandler => (req, res, next) => {
  try {
    res.locals.user = jwt.verify(req.headers.authorization?.replace("Bearer ", "") ?? "", secret);
  } catch {
    check(false, 401, "Login required");
  }
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  check(res.locals.user.role === "admin", 403, "Admin only");
  next();
};
