import { z } from 'zod'
import { pool, tx } from '../db'
import { HttpError } from '../http'
export const COLS =
  'id,event_code,name,venue,category,description,image_url,date_time,ticket_price::text AS ticket_price,total_seats,available_seats'
export const toEvent = (r: any) => ({
  id: r.id,
  eventCode: r.event_code,
  name: r.name,
  venue: r.venue,
  category: r.category,
  description: r.description,
  imageUrl: r.image_url,
  dateTime: new Date(r.date_time).toISOString(),
  ticketPrice: r.ticket_price,
  totalSeats: r.total_seats,
  availableSeats: r.available_seats,
})
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{2,29}$/, 'Use 3-30 letters, numbers or hyphens')
const base = {
  eventCode: code,
  name: z.string().trim().min(2, 'Enter an event name').max(120),
  venue: z.string().trim().min(2, 'Enter a venue').max(120),
  category: z.string().trim().min(2, 'Enter a category').max(40),
  description: z.string().trim().max(4000).nullish(),
  imageUrl: z.string().trim().url('Enter a valid image URL').max(500).nullish(),
  dateTime: z.string().datetime({ offset: true, message: 'Use an ISO date and time' }),
  ticketPrice: z
    .number({ message: 'Enter a price' })
    .min(0, 'Price cannot be negative')
    .max(1_000_000)
    .multipleOf(0.01, 'Use at most 2 decimals'),
  totalSeats: z
    .number({ message: 'Enter seat count' })
    .int('Seats must be a whole number')
    .min(1, 'At least 1 seat')
    .max(200_000),
}
export const createSchema = z.object(base).refine((v) => new Date(v.dateTime) > new Date(), {
  path: ['dateTime'],
  message: 'Event must be in the future',
})
export const updateSchema = z
  .object(base)
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' })
export const seatsSchema = z.object({
  seats: z
    .number({ message: 'Enter a number of seats' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat')
    .max(200_000),
})
const num = z.coerce.number()
export const searchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  venue: z.string().trim().max(100).optional(),
  category: z.string().trim().max(40).optional(),
  from: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  to: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  minPrice: num.min(0).optional(),
  maxPrice: num.min(0).optional(),
  sort: z.enum(['date', 'dateDesc', 'priceAsc', 'priceDesc', 'name']).default('date'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  includePast: z.enum(['true', 'false']).optional(),
})
const dupe = (e: any) => {
  if (e?.code === '23505')
    throw new HttpError(409, 'An event with this code already exists', {
      eventCode: 'Already in use',
    })
  throw e
}
export async function createEvent(v: z.infer<typeof createSchema>) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO events(event_code,name,venue,category,description,image_url,date_time,ticket_price,total_seats,available_seats) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$9) RETURNING ${COLS}`,
      [
        v.eventCode,
        v.name,
        v.venue,
        v.category,
        v.description ?? null,
        v.imageUrl ?? null,
        v.dateTime,
        v.ticketPrice,
        v.totalSeats,
      ],
    )
    return toEvent(rows[0])
  } catch (e) {
    return dupe(e)
  }
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Finds one event by its UUID or, for readable URLs, by its event code (case-insensitive). */
export async function getEvent(ref: string) {
  const byId = UUID.test(ref)
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM events WHERE ${byId ? 'id=$1' : 'LOWER(event_code)=LOWER($1)'}`,
    [ref],
  )
  if (!rows[0]) throw new HttpError(404, 'Event not found')
  return toEvent(rows[0])
}
const colMap: Record<string, string> = {
  eventCode: 'event_code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  description: 'description',
  imageUrl: 'image_url',
  dateTime: 'date_time',
  ticketPrice: 'ticket_price',
}
/**
 * Partially updates an event. When `totalSeats` changes, `availableSeats` moves by the same
 * amount, and the change is refused if it would drop below the seats already booked.
 */
export async function updateEvent(id: string, patch: z.infer<typeof updateSchema>) {
  try {
    return await tx(async (c) => {
      const cur = (
        await c.query('SELECT total_seats,available_seats FROM events WHERE id=$1 FOR UPDATE', [id])
      ).rows[0]
      if (!cur) throw new HttpError(404, 'Event not found')
      const sets: string[] = [],
        vals: unknown[] = [],
        set = (col: string, v: unknown) => {
          vals.push(v)
          sets.push(`${col}=$${vals.length}`)
        }
      for (const [k, col] of Object.entries(colMap))
        if ((patch as any)[k] !== undefined) set(col, (patch as any)[k])
      if (patch.totalSeats !== undefined) {
        const avail = cur.available_seats + (patch.totalSeats - cur.total_seats)
        if (avail < 0)
          throw new HttpError(
            400,
            `Cannot go below the ${cur.total_seats - cur.available_seats} seats already booked`,
            { totalSeats: 'Too low' },
          )
        set('total_seats', patch.totalSeats)
        set('available_seats', avail)
      }
      vals.push(id)
      const { rows } = await c.query(
        `UPDATE events SET ${sets.join(',')},updated_at=now() WHERE id=$${vals.length} RETURNING ${COLS}`,
        vals,
      )
      return toEvent(rows[0])
    })
  } catch (e) {
    return dupe(e)
  }
}
/** Deletes an event. The foreign key is RESTRICT, so events with bookings cannot be deleted. */
export async function deleteEvent(id: string) {
  try {
    const r = await pool.query('DELETE FROM events WHERE id=$1', [id])
    if (!r.rowCount) throw new HttpError(404, 'Event not found')
  } catch (e: any) {
    if (e?.code === '23503')
      throw new HttpError(
        409,
        'This event has bookings and cannot be deleted. Booking history is kept.',
      )
    throw e
  }
}
/** Adds seats to both the total and the available inventory in one atomic statement. */
export async function addSeats(id: string, seats: number) {
  const { rows } = await pool.query(
    `UPDATE events SET total_seats=total_seats+$2,available_seats=available_seats+$2,updated_at=now() WHERE id=$1 RETURNING ${COLS}`,
    [id, seats],
  )
  if (!rows[0]) throw new HttpError(404, 'Event not found')
  return toEvent(rows[0])
}
const like = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`
const endOfDay = (d: string) =>
  d.length === 10 ? new Date(new Date(d + 'T00:00:00Z').getTime() + 864e5 - 1).toISOString() : d
const ORDER: Record<string, string> = {
  date: 'date_time ASC',
  dateDesc: 'date_time DESC',
  priceAsc: 'events.ticket_price ASC,date_time ASC',
  priceDesc: 'events.ticket_price DESC,date_time ASC',
  name: 'name ASC',
}
/**
 * Filters, sorts and paginates events. Search text is escaped so `%` and `_` match literally,
 * and all values are passed as query parameters (no string-built SQL from user input).
 * Only admins may list past events.
 */
export async function searchEvents(q: z.infer<typeof searchSchema>, isAdmin: boolean) {
  const w: string[] = [],
    v: unknown[] = [],
    add = (sql: string, val: unknown) => {
      v.push(val)
      w.push(sql.replaceAll('?', `$${v.length}`))
    }
  if (!(q.includePast === 'true' && isAdmin)) w.push('date_time>now()')
  if (q.q) add('(name ILIKE ? OR venue ILIKE ? OR event_code ILIKE ?)', like(q.q))
  if (q.venue) add('venue ILIKE ?', like(q.venue))
  if (q.category) add('lower(category)=lower(?)', q.category)
  if (q.from) add('date_time>=?', q.from.length === 10 ? q.from + 'T00:00:00Z' : q.from)
  if (q.to) add('date_time<=?', endOfDay(q.to))
  if (q.minPrice !== undefined) add('ticket_price>=?', q.minPrice)
  if (q.maxPrice !== undefined) add('ticket_price<=?', q.maxPrice)
  const where = w.length ? 'WHERE ' + w.join(' AND ') : ''
  const total = (await pool.query(`SELECT count(*)::int c FROM events ${where}`, v)).rows[0].c
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM events ${where} ORDER BY ${ORDER[q.sort]} LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`,
    v,
  )
  return { data: rows.map(toEvent), meta: { page: q.page, pageSize: q.pageSize, total } }
}
