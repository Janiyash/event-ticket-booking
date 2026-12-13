import { describe, it, expect } from 'vitest'
import { app, request, pool, useCleanDb, mkUser, mkEvent, seatsLeft, days } from './helpers'
useCleanDb()
const book = (id: string, h: any, tickets: any) =>
  request(app).post(`/api/events/${id}/book`).set(h).send({ tickets })
describe('booking', () => {
  it('books tickets, calculates total and reduces inventory', async () => {
    const u = await mkUser(),
      id = await mkEvent({ price: '500.00', seats: 10 })
    const r = await book(id, u.h, 2)
    expect(r.status).toBe(201)
    expect(r.body.data).toMatchObject({ tickets: 2, totalPrice: '1000.00', status: 'CONFIRMED' })
    expect(r.body.data.bookingDate).toBeTruthy()
    expect(await seatsLeft(id)).toBe(8)
  })
  it('requires login', async () => {
    const id = await mkEvent()
    expect((await request(app).post(`/api/events/${id}/book`).send({ tickets: 1 })).status).toBe(
      401,
    )
  })
  it('allows booking exactly the remaining seats, then reports sold out', async () => {
    const u = await mkUser(),
      id = await mkEvent({ seats: 3 })
    expect((await book(id, u.h, 3)).status).toBe(201)
    expect(await seatsLeft(id)).toBe(0)
    const r = await book(id, u.h, 1)
    expect(r.status).toBe(409)
    expect(r.body.error.message).toMatch(/sold out/i)
  })
  it('rejects more than available without changing inventory', async () => {
    const u = await mkUser(),
      id = await mkEvent({ seats: 4 })
    expect((await book(id, u.h, 5)).status).toBe(409)
    expect(await seatsLeft(id)).toBe(4)
    expect((await pool.query('SELECT count(*)::int c FROM bookings')).rows[0].c).toBe(0)
  })
  it.each([0, -1, 1.5, '2', null])('rejects invalid quantity %s', async (q) => {
    const u = await mkUser(),
      id = await mkEvent()
    expect((await book(id, u.h, q)).status).toBe(400)
    expect(await seatsLeft(id)).toBe(10)
  })
  it('rejects past events and unknown events', async () => {
    const u = await mkUser(),
      id = await mkEvent({ date: days(-1) })
    expect((await book(id, u.h, 1)).status).toBe(400)
    expect(await seatsLeft(id)).toBe(10)
    expect((await book('00000000-0000-4000-8000-000000000000', u.h, 1)).status).toBe(404)
  })
  it('never oversells under concurrent single-ticket requests', async () => {
    const us = await Promise.all([mkUser(), mkUser(), mkUser()]),
      id = await mkEvent({ seats: 5 })
    const rs = await Promise.all(Array.from({ length: 15 }, (_, i) => book(id, us[i % 3].h, 1)))
    expect(rs.filter((r) => r.status === 201)).toHaveLength(5)
    expect(rs.filter((r) => r.status === 409)).toHaveLength(10)
    expect(await seatsLeft(id)).toBe(0)
    expect((await pool.query('SELECT sum(tickets)::int s FROM bookings')).rows[0].s).toBe(5)
  })
  it('never oversells under concurrent multi-ticket requests', async () => {
    const u = await mkUser(),
      id = await mkEvent({ seats: 10 })
    const rs = await Promise.all(Array.from({ length: 8 }, () => book(id, u.h, 3)))
    expect(rs.filter((r) => r.status === 201)).toHaveLength(3)
    expect(await seatsLeft(id)).toBe(1)
  })
  it('keeps the original price when the admin changes the price later', async () => {
    const u = await mkUser(),
      a = await mkUser('ADMIN'),
      id = await mkEvent({ price: '500.00' })
    await book(id, u.h, 2)
    await request(app).put(`/api/events/${id}`).set(a.h).send({ ticketPrice: 900 })
    const r = await request(app).get('/api/bookings/me').set(u.h)
    expect(r.body.data[0].totalPrice).toBe('1000.00')
    expect(r.body.data[0].event.ticketPrice).toBe('900.00')
  })
})
describe('booking history', () => {
  it("shows only the caller's bookings, with event details", async () => {
    const a = await mkUser(),
      b = await mkUser(),
      id = await mkEvent()
    await book(id, a.h, 1)
    expect((await request(app).get('/api/bookings/me').set(b.h)).body.data).toHaveLength(0)
    const r = await request(app).get('/api/bookings/me').set(a.h)
    expect(r.body.data).toHaveLength(1)
    expect(r.body.data[0].event.id).toBe(id)
    expect((await request(app).get('/api/bookings/me')).status).toBe(401)
  })
})
describe('cancellation', () => {
  const setup = async (tickets = 2) => {
    const u = await mkUser(),
      id = await mkEvent({ seats: 10 }),
      r = await book(id, u.h, tickets)
    return { u, id, bid: r.body.data.id as string }
  }
  it('cancels, restores seats and keeps the record', async () => {
    const { u, id, bid } = await setup()
    const r = await request(app).post(`/api/bookings/${bid}/cancel`).set(u.h)
    expect(r.status).toBe(200)
    expect(r.body.data.status).toBe('CANCELLED')
    expect(await seatsLeft(id)).toBe(10)
    expect((await request(app).get('/api/bookings/me').set(u.h)).body.data[0].status).toBe(
      'CANCELLED',
    )
  })
  it("forbids cancelling someone else's booking", async () => {
    const { id, bid } = await setup(),
      o = await mkUser()
    expect((await request(app).post(`/api/bookings/${bid}/cancel`).set(o.h)).status).toBe(403)
    expect(await seatsLeft(id)).toBe(8)
  })
  it('rejects cancellation after the event started', async () => {
    const { u, id, bid } = await setup()
    await pool.query("UPDATE events SET date_time=now()-interval '1 hour' WHERE id=$1", [id])
    expect((await request(app).post(`/api/bookings/${bid}/cancel`).set(u.h)).status).toBe(400)
    expect(await seatsLeft(id)).toBe(8)
  })
  it('rejects a second cancellation without restoring seats twice', async () => {
    const { u, id, bid } = await setup()
    await request(app).post(`/api/bookings/${bid}/cancel`).set(u.h)
    expect((await request(app).post(`/api/bookings/${bid}/cancel`).set(u.h)).status).toBe(409)
    expect(await seatsLeft(id)).toBe(10)
  })
  it('restores seats once when cancelled concurrently', async () => {
    const { u, id, bid } = await setup()
    const rs = await Promise.all(
      [1, 2, 3].map(() => request(app).post(`/api/bookings/${bid}/cancel`).set(u.h)),
    )
    expect(rs.filter((r) => r.status === 200)).toHaveLength(1)
    expect(await seatsLeft(id)).toBe(10)
  })
  it('returns 404 for unknown bookings', async () => {
    const u = await mkUser()
    expect((await request(app).post('/api/bookings/not-an-id/cancel').set(u.h)).status).toBe(404)
  })
})
describe('adding seats', () => {
  const add = (id: string, h: any, seats: any) =>
    request(app).post(`/api/events/${id}/add-seats`).set(h).send({ seats })
  it('admin adds seats to total and available', async () => {
    const a = await mkUser('ADMIN'),
      u = await mkUser(),
      id = await mkEvent({ seats: 5 })
    await book(id, u.h, 2)
    const r = await add(id, a.h, 5)
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ totalSeats: 10, availableSeats: 8 })
  })
  it('rejects normal users and anonymous callers', async () => {
    const u = await mkUser(),
      id = await mkEvent()
    expect((await add(id, u.h, 5)).status).toBe(403)
    expect((await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 5 })).status).toBe(
      401,
    )
  })
  it.each([0, -3, 1.5, 'x'])('rejects invalid seat count %s', async (s) => {
    const a = await mkUser('ADMIN'),
      id = await mkEvent()
    expect((await add(id, a.h, s)).status).toBe(400)
  })
  it('404s for an unknown event', async () => {
    const a = await mkUser('ADMIN')
    expect((await add('00000000-0000-4000-8000-000000000000', a.h, 2)).status).toBe(404)
  })
})

describe('ticket quantity', () => {
  it('allows any number up to the seats left', async () => {
    const u = await mkUser(),
      id = await mkEvent({ seats: 50 })
    expect((await book(id, u.h, 11)).status).toBe(201)
    expect(await seatsLeft(id)).toBe(39)
    expect((await book(id, u.h, 40)).status).toBe(409)
    expect((await book(id, u.h, 39)).status).toBe(201)
    expect(await seatsLeft(id)).toBe(0)
  })
  it('rejects an absurdly large number with a clear error', async () => {
    const u = await mkUser(),
      id = await mkEvent()
    expect((await book(id, u.h, 3_000_000_000)).status).toBe(400)
  })
})
