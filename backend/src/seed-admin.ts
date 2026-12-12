import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from './db'
const { ADMIN_EMAIL: e, ADMIN_PASSWORD: p } = process.env
if (!e || !p || p.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ chars) in .env')
  process.exit(1)
}
await pool.query(
  "INSERT INTO users(name,email,password_hash,role) VALUES('Administrator',lower($1),$2,'ADMIN') ON CONFLICT (lower(email)) DO UPDATE SET role='ADMIN',password_hash=EXCLUDED.password_hash",
  [e, await bcrypt.hash(p, 12)],
)
console.log('Admin ready:', e)
await pool.end()
