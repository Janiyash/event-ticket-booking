import { Router } from 'express'
import { z } from 'zod'
import { isAdminUser, optionalAuth, requireAdmin, requireAuth, type AuthedRequest } from '../auth'
import { parse, uuid, wrap } from '../http'
import * as ev from '../services/events'
import { bookTickets } from '../services/bookings'
export const eventsRouter = Router()
const reads = process.env.PUBLIC_EVENT_READS === 'false' ? [requireAuth] : [optionalAuth]
const list = wrap(async (req: AuthedRequest, res) => {
  const q = parse(ev.searchSchema, req.query)
  res.json(
    await ev.searchEvents(
      q,
      q.includePast === 'true' && !!req.auth && (await isAdminUser(req.auth.id)),
    ),
  )
})
eventsRouter.get('/', ...reads, list)
eventsRouter.get('/search', ...reads, list)
eventsRouter.get(
  '/:id',
  ...reads,
  wrap(async (req, res) => {
    res.json({ data: await ev.getEvent(String(req.params.id)) })
  }),
)
eventsRouter.post(
  '/',
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    res.status(201).json({ data: await ev.createEvent(parse(ev.createSchema, req.body)) })
  }),
)
eventsRouter.put(
  '/:id',
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    res.json({ data: await ev.updateEvent(uuid(req.params.id), parse(ev.updateSchema, req.body)) })
  }),
)
eventsRouter.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    await ev.deleteEvent(uuid(req.params.id))
    res.status(204).end()
  }),
)
eventsRouter.post(
  '/:id/add-seats',
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    res.json({
      data: await ev.addSeats(uuid(req.params.id), parse(ev.seatsSchema, req.body).seats),
    })
  }),
)
const bookSchema = z.object({
  tickets: z
    .number({ message: 'Choose how many tickets' })
    .int('Tickets must be a whole number')
    .min(1, 'Book at least 1 ticket')
    .max(10, 'You can book up to 10 tickets at once'),,
})
eventsRouter.post(
  '/:id/book',
  requireAuth,
  wrap(async (req: AuthedRequest, res) => {
    const id = uuid(req.params.id),
      { tickets } = parse(bookSchema, req.body)
    res.status(201).json({ data: await bookTickets(req.auth!.id, id, tickets) })
  }),
)
