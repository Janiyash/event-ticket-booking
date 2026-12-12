import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { authRouter } from './auth'
import { HttpError } from './http'
import { eventsRouter } from './routes/events'
import { bookingsRouter } from './routes/bookings'
export const app = express()
app.use(helmet())
app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }))
app.use(express.json({ limit: '100kb' }))
app.use('/api/auth', authRouter)
app.use('/api/events', eventsRouter)
app.use('/api/bookings', bookingsRouter)
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')))
app.use((e: any, _req: Request, res: Response, _next: NextFunction) => {
  if (e instanceof HttpError)
    return res.status(e.status).json({ error: { message: e.message, fields: e.fields } })
  if (e?.type === 'entity.parse.failed')
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } })
  console.error(e)
  res.status(500).json({ error: { message: 'Something went wrong on our side. Try again.' } })
})
