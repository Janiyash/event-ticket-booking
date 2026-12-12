import { pool, tx } from '../db'
import { HttpError } from '../http'
import { toEvent } from './events'
const BK = `b.id,b.tickets,b.total_price::text AS total_price,b.booking_date,b.status,e.id AS event_id,e.event_code,e.name,e.venue,e.category,e.description,e.image_url,e.date_time,e.ticket_price::text AS ticket_price,e.total_seats,e.available_seats`
const toBooking = (r: any) => ({
  id: r.id,
  tickets: r.tickets,
  totalPrice: r.total_price,
  bookingDate: new Date(r.booking_date).toISOString(),
  status: r.status,
  event: toEvent({ ...r, id: r.event_id }),
})
/**
 * Books `tickets` seats for a user in a single database transaction.
 *
 * Overselling is prevented by one atomic conditional UPDATE: the row lock it takes makes
 * concurrent buyers queue up, and the `available_seats >= n` guard means availability can never
 * go below zero. The booking insert is in the same transaction, so a failure leaves nothing behind.
 * The total price is computed in SQL (numeric) from the price at the moment of booking.
 */
export async function bookTickets(userId: string, eventId: string, tickets: number) {
  const id = await tx(async (c) => {
    // One atomic conditional UPDATE reserves the seats; concurrent buyers queue on the row lock and can never push availability below zero.
    const u = await c.query(
      'UPDATE events SET available_seats=available_seats-$2,updated_at=now() WHERE id=$1 AND available_seats>=$2 AND date_time>now() RETURNING ticket_price::text AS price',
      [eventId, tickets],
    )
    if (!u.rows[0]) {
      const { rows } = await c.query('SELECT date_time,available_seats FROM events WHERE id=$1', [
        eventId,
      ])
      if (!rows[0]) throw new HttpError(404, 'Event not found')
      if (new Date(rows[0].date_time) <= new Date())
        throw new HttpError(400, 'This event has already started')
      throw new HttpError(
        409,
        rows[0].available_seats === 0
          ? 'This event is sold out'
          : `Only ${rows[0].available_seats} tickets are left`,
        { tickets: 'Not enough seats' },
      )
    }
    const b = await c.query(
      "INSERT INTO bookings(user_id,event_id,tickets,total_price,status) VALUES($1,$2,$3::int,$4::numeric*$3::int,'CONFIRMED') RETURNING id",
      [userId, eventId, tickets, u.rows[0].price],
    )
    return b.rows[0].id as string
  })
  return getBooking(id)
}
async function getBooking(id: string) {
  const { rows } = await pool.query(
    `SELECT ${BK} FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=$1`,
    [id],
  )
  return toBooking(rows[0])
}
export async function myBookings(userId: string) {
  const { rows } = await pool.query(
    `SELECT ${BK} FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=$1 ORDER BY b.booking_date DESC`,
    [userId],
  )
  return rows.map(toBooking)
}
/**
 * Cancels a booking. Rules: only the owner, only before the event starts, only once.
 * The booking row is locked (FOR UPDATE) so concurrent cancellations cannot restore seats twice.
 * The record is kept with status CANCELLED so booking history is preserved.
 */
export async function cancelBooking(userId: string, bookingId: string) {
  await tx(async (c) => {
    const { rows } = await c.query(
      'SELECT b.user_id,b.event_id,b.tickets,b.status,e.date_time FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=$1 FOR UPDATE OF b',
      [bookingId],
    )
    const b = rows[0]
    if (!b) throw new HttpError(404, 'Booking not found')
    if (b.user_id !== userId) throw new HttpError(403, 'You can only cancel your own bookings')
    if (b.status === 'CANCELLED') throw new HttpError(409, 'This booking is already cancelled')
    if (new Date(b.date_time) <= new Date())
      throw new HttpError(
        400,
        'This event has already started, so the booking can no longer be cancelled',
      )
    await c.query("UPDATE bookings SET status='CANCELLED',updated_at=now() WHERE id=$1", [
      bookingId,
    ])
    await c.query(
      'UPDATE events SET available_seats=LEAST(total_seats,available_seats+$2),updated_at=now() WHERE id=$1',
      [b.event_id, b.tickets],
    )
  })
  return getBooking(bookingId)
}
