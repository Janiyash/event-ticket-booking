import { describe, it, expect } from 'vitest'
import { app, request, pool, useCleanDb, mkUser, mkEvent, days } from './helpers'
useCleanDb()
/** GET as a signed-in user: event reads are protected. */
const read = async (url: string) => request(app).get(url).set((await mkUser()).h)
const body = (o: any = {}) => ({
  eventCode: 'ROCK-2026',
  name: 'Rock Night',
  venue: 'Palace Grounds',
  category: 'Music',
  dateTime: days(10).toISOString(),
  ticketPrice: 1500,
  totalSeats: 100,
  ...o,
})
describe('create event', () => {
  it('admin creates an event', async () => {
    const a = await mkUser('ADMIN')
    const r = await request(app).post('/api/events').set(a.h).send(body())
    expect(r.status).toBe(201)
    expect(r.body.data).toMatchObject({
      eventCode: 'ROCK-2026',
      availableSeats: 100,
      totalSeats: 100,
      ticketPrice: '1500.00',
    })
  })
  it('rejects a normal user (403) and anonymous (401)', async () => {
    const u = await mkUser()
    expect((await request(app).post('/api/events').set(u.h).send(body())).status).toBe(403)
    expect((await request(app).post('/api/events').send(body())).status).toBe(401)
  })
  it('rejects a duplicate event code with 409', async () => {
    const a = await mkUser('ADMIN')
    await request(app).post('/api/events').set(a.h).send(body())
    const r = await request(app)
      .post('/api/events')
      .set(a.h)
      .send(body({ name: 'Other' }))
    expect(r.status).toBe(409)
    expect(r.body.error.fields.eventCode).toBeTruthy()
  })
  it('validates input', async () => {
    const a = await mkUser('ADMIN')
    for (const b of [
      body({ ticketPrice: -1 }),
      body({ totalSeats: 0 }),
      body({ totalSeats: 2.5 }),
      body({ dateTime: days(-1).toISOString() }),
      body({ name: '' }),
      body({ dateTime: 'tomorrow' }),
    ])
      expect((await request(app).post('/api/events').set(a.h).send(b)).status).toBe(400)
  })
})
describe('update and delete', () => {
  it('admin updates; user cannot; unknown id 404', async () => {
    const a = await mkUser('ADMIN'),
      u = await mkUser(),
      id = await mkEvent()
    const r = await request(app)
      .put(`/api/events/${id}`)
      .set(a.h)
      .send({ name: 'Renamed', ticketPrice: 700 })
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ name: 'Renamed', ticketPrice: '700.00' })
    expect((await request(app).put(`/api/events/${id}`).set(u.h).send({ name: 'x' })).status).toBe(
      403,
    )
    expect(
      (
        await request(app)
          .put('/api/events/00000000-0000-4000-8000-000000000000')
          .set(a.h)
          .send({ name: 'xx' })
      ).status,
    ).toBe(404)
  })
  it('rejects a code that another event uses', async () => {
    const a = await mkUser('ADMIN')
    await mkEvent({ code: 'TAKEN' })
    const id = await mkEvent()
    expect(
      (await request(app).put(`/api/events/${id}`).set(a.h).send({ eventCode: 'TAKEN' })).status,
    ).toBe(409)
  })
  it('keeps seat inventory consistent when total seats change', async () => {
    const a = await mkUser('ADMIN'),
      id = await mkEvent({ seats: 10 })
    await pool.query('UPDATE events SET available_seats=6 WHERE id=$1', [id])
    expect(
      (await request(app).put(`/api/events/${id}`).set(a.h).send({ totalSeats: 3 })).status,
    ).toBe(400)
    const r = await request(app).put(`/api/events/${id}`).set(a.h).send({ totalSeats: 20 })
    expect(r.body.data).toMatchObject({ totalSeats: 20, availableSeats: 16 })
  })
  it('deletes an event with no bookings', async () => {
    const a = await mkUser('ADMIN'),
      id = await mkEvent()
    expect((await request(app).delete(`/api/events/${id}`).set(a.h)).status).toBe(204)
    expect((await read(`/api/events/${id}`)).status).toBe(404)
  })
  it('refuses to delete an event that has bookings (history is kept)', async () => {
    const a = await mkUser('ADMIN'),
      u = await mkUser(),
      id = await mkEvent()
    await request(app).post(`/api/events/${id}/book`).set(u.h).send({ tickets: 1 })
    expect((await request(app).delete(`/api/events/${id}`).set(a.h)).status).toBe(409)
    expect((await read(`/api/events/${id}`)).status).toBe(200)
    expect((await request(app).delete(`/api/events/${id}`).set(u.h)).status).toBe(403)
  })
})
describe('search and listing', () => {
  const seed = async () => {
    await mkEvent({
      name: 'Jazz Evening',
      venue: 'Blue Room',
      category: 'Music',
      price: '300',
      date: days(3),
    })
    await mkEvent({
      name: 'Stand-up Special',
      venue: 'Laugh Hall',
      category: 'Comedy',
      price: '800',
      date: days(10),
    })
    await mkEvent({
      name: 'Cricket Final',
      venue: 'Big Stadium',
      category: 'Sport',
      price: '2000',
      date: days(20),
    })
    await mkEvent({
      name: 'Old Gig',
      venue: 'Blue Room',
      category: 'Music',
      price: '100',
      date: days(-5),
    })
  }
  const names = (r: any) => r.body.data.map((e: any) => e.name)
  it('lists upcoming events only, soonest first', async () => {
    await seed()
    const r = await read('/api/events')
    expect(names(r)).toEqual(['Jazz Evening', 'Stand-up Special', 'Cricket Final'])
    expect(r.body.meta.total).toBe(3)
  })
  it('searches by name, venue and category', async () => {
    await seed()
    expect(names(await read('/api/events/search?q=jazz'))).toEqual(['Jazz Evening'])
    expect(names(await read('/api/events/search?venue=laugh'))).toEqual([
      'Stand-up Special',
    ])
    expect(names(await read('/api/events/search?category=sport'))).toEqual([
      'Cricket Final',
    ])
  })
  it('filters by date range and price range', async () => {
    await seed()
    const f = days(5).toISOString(),
      t = days(15).toISOString()
    expect(names(await read(`/api/events/search?from=${f}&to=${t}`))).toEqual([
      'Stand-up Special',
    ])
    expect(names(await read('/api/events/search?minPrice=500&maxPrice=1000'))).toEqual([
      'Stand-up Special',
    ])
  })
  it('sorts and paginates', async () => {
    await seed()
    expect(names(await read('/api/events/search?sort=priceDesc'))[0]).toBe(
      'Cricket Final',
    )
    const r = await read('/api/events/search?pageSize=2&page=2')
    expect(r.body.data).toHaveLength(1)
    expect(r.body.meta).toMatchObject({ page: 2, pageSize: 2, total: 3 })
  })
  it('past events only appear for admins who ask', async () => {
    await seed()
    const a = await mkUser('ADMIN'),
      u = await mkUser()
    expect(names(await request(app).get('/api/events/search?includePast=true').set(a.h))).toContain(
      'Old Gig',
    )
    expect(
      names(await request(app).get('/api/events/search?includePast=true').set(u.h)),
    ).not.toContain('Old Gig')
  })
  it('rejects invalid query parameters', async () => {
    expect((await read('/api/events/search?minPrice=abc')).status).toBe(400)
  })
  it('treats % and _ in search text literally', async () => {
    await seed()
    expect(names(await read('/api/events/search?q=%25'))).toEqual([])
  })
})

describe('get one event by id or event code', () => {
  it('finds an event by its UUID', async () => {
    const id = await mkEvent({ code: 'JAZZ-1', name: 'Jazz Night' })
    const r = await read(`/api/events/${id}`)
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ id, eventCode: 'JAZZ-1', name: 'Jazz Night' })
  })
  it('finds an event by its code, ignoring letter case', async () => {
    const id = await mkEvent({ code: 'JAZZ-1' })
    for (const ref of ['JAZZ-1', 'jazz-1', 'Jazz-1']) {
      const r = await read(`/api/events/${ref}`)
      expect(r.status).toBe(200)
      expect(r.body.data.id).toBe(id)
    }
  })
  it('returns 404 for an unknown code or malformed id', async () => {
    await mkEvent({ code: 'JAZZ-1' })
    for (const ref of ['NOPE-9', 'not-a-uuid', '00000000-0000-0000-0000-000000000000']) {
      const r = await read(`/api/events/${ref}`)
      expect(r.status).toBe(404)
      expect(r.body.error.message).toBe('Event not found')
    }
  })
  it('does not treat SQL-looking text in the reference as anything but a code', async () => {
    await mkEvent({ code: 'JAZZ-1' })
    const r = await read(`/api/events/${encodeURIComponent("x' OR '1'='1")}`)
    expect(r.status).toBe(404)
  })
})

describe('event reads are protected', () => {
  it('rejects visitors who are not logged in', async () => {
    const id = await mkEvent()
    for (const url of ['/api/events', '/api/events/search', `/api/events/${id}`])
      expect((await request(app).get(url)).status).toBe(401)
  })
})
