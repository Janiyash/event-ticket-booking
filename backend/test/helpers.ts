import request from 'supertest'
import { beforeAll, beforeEach, afterAll } from 'vitest'
export const { app } = await import('../src/app')
export const { pool } = await import('../src/db')
const { migrate } = await import('../src/migrate')
export { request }
export function useCleanDb() {
  beforeAll(async () => {
    await migrate()
  })
  beforeEach(async () => {
    await pool.query('TRUNCATE bookings,events,users CASCADE')
  })
  afterAll(async () => {
    await pool.end()
  })
}
let n = 0
export async function mkUser(role: 'USER' | 'ADMIN' = 'USER') {
  const email = `u${++n}-${Date.now()}@example.com`
  const r = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123' })
  if (role === 'ADMIN') await pool.query("UPDATE users SET role='ADMIN' WHERE email=$1", [email])
  return { id: r.body.data.user.id as string, h: { Authorization: `Bearer ${r.body.data.token}` } }
}
export async function mkEvent(o: Record<string, any> = {}) {
  const e = {
    code: `EV${++n}-${Math.floor(Math.random() * 1e5)}`,
    name: 'Test Event',
    venue: 'Test Hall',
    category: 'Music',
    date: new Date(Date.now() + 7 * 864e5),
    price: '500.00',
    seats: 10,
    ...o,
  }
  const { rows } = await pool.query(
    'INSERT INTO events(event_code,name,venue,category,date_time,ticket_price,total_seats,available_seats) VALUES($1,$2,$3,$4,$5,$6,$7,$7) RETURNING id',
    [e.code, e.name, e.venue, e.category, e.date, e.price, e.seats],
  )
  return rows[0].id as string
}
export const seatsLeft = async (id: string) =>
  (await pool.query('SELECT available_seats FROM events WHERE id=$1', [id])).rows[0]
    .available_seats as number
export const days = (d: number) => new Date(Date.now() + d * 864e5)
