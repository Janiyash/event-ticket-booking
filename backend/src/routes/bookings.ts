import { Router } from 'express'
import { requireAuth, type AuthedRequest } from '../auth'
import { uuid, wrap } from '../http'
import { cancelBooking, myBookings } from '../services/bookings'
export const bookingsRouter = Router()
bookingsRouter.get(
  '/me',
  requireAuth,
  wrap(async (req: AuthedRequest, res) => {
    res.json({ data: await myBookings(req.auth!.id) })
  }),
)
bookingsRouter.post(
  '/:id/cancel',
  requireAuth,
  wrap(async (req: AuthedRequest, res) => {
    res.json({ data: await cancelBooking(req.auth!.id, uuid(req.params.id)) })
  }),
)
