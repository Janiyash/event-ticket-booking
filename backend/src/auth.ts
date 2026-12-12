import { Router, type Request, type Response, type NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { pool } from './db'
import { HttpError, parse, wrap } from './http'
export { HttpError }
const COST = Number(process.env.BCRYPT_COST ?? 12)
const secret = () => {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 16) throw new Error('JWT_SECRET must be set (16+ chars)')
  return s
}
const row2user = (r: any) => ({ id: r.id, name: r.name, email: r.email, role: r.role })
const sign = (u: { id: string; role: string }) =>
  jwt.sign({ sub: u.id, role: u.role }, secret(), { expiresIn: '7d' })
const email = z.string().trim().toLowerCase().email('Enter a valid email address')
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72),
})
const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') })
export const authRouter = Router()
authRouter.post('/register', async (req, res, next) => {
  try {
    const v = parse(registerSchema, req.body),
      hash = await bcrypt.hash(v.password, COST)
    try {
      const { rows } = await pool.query(
        "INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'USER') RETURNING *",
        [v.name, v.email, hash],
      )
      res.status(201).json({ data: { token: sign(rows[0]), user: row2user(rows[0]) } })
    } catch (e: any) {
      if (e.code === '23505')
        throw new HttpError(409, 'An account with this email already exists', {
          email: 'Already registered',
        })
      throw e
    }
  } catch (e) {
    next(e)
  }
})
const dummy = bcrypt.hashSync('not-a-real-password', COST)
authRouter.post('/login', async (req, res, next) => {
  try {
    const v = parse(loginSchema, req.body)
    const { rows } = await pool.query('SELECT * FROM users WHERE lower(email)=$1', [v.email])
    const ok = await bcrypt.compare(v.password, rows[0]?.password_hash ?? dummy)
    if (!rows[0] || !ok) throw new HttpError(401, 'Incorrect email or password')
    res.json({ data: { token: sign(rows[0]), user: row2user(rows[0]) } })
  } catch (e) {
    next(e)
  }
})
export type AuthedRequest = Request & { auth?: { id: string; role: string } }
export const requireAuth = (req: AuthedRequest, _res: Response, next: NextFunction) => {
  const h = req.headers.authorization
  if (!h?.startsWith('Bearer ')) return next(new HttpError(401, 'Log in to continue'))
  try {
    const p = jwt.verify(h.slice(7), secret()) as jwt.JwtPayload
    req.auth = { id: String(p.sub), role: String(p.role) }
    next()
  } catch {
    next(new HttpError(401, 'Your session has expired. Log in again'))
  }
}
authRouter.get('/me', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE id=$1', [req.auth!.id])
    if (!rows[0]) throw new HttpError(401, 'Account no longer exists')
    res.json({ data: row2user(rows[0]) })
  } catch (e) {
    next(e)
  }
})

export const optionalAuth = (req: AuthedRequest, _res: Response, next: NextFunction) => {
  const h = req.headers.authorization
  if (!h?.startsWith('Bearer ')) return next()
  try {
    const p = jwt.verify(h.slice(7), secret()) as jwt.JwtPayload
    req.auth = { id: String(p.sub), role: String(p.role) }
  } catch {}
  next()
}
export const isAdminUser = async (id: string) =>
  (await pool.query('SELECT role FROM users WHERE id=$1', [id])).rows[0]?.role === 'ADMIN'
export const requireAdmin = wrap(async (req: AuthedRequest, _res, next) => {
  if (!(await isAdminUser(req.auth!.id))) throw new HttpError(403, 'Administrator access required')
  next()
})
