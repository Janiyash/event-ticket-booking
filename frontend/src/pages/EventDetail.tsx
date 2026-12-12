import { useParams, useNavigate, useLocation, Navigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarBlank as CalendarDays, Clock, Hash, MapPin } from '@phosphor-icons/react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { usePageTitle } from '../utils/title'
import { api, ApiError } from '../services/api'
import { useAuth } from '../context/auth'
import { Poster } from '../components/Poster'
import { Loading, ErrorState } from '../components/States'
import { money, parts, started, stock, eventPath } from '../utils/format'
export default function EventDetail() {
  const { id = '' } = useParams(),
    nav = useNavigate(),
    loc = useLocation(),
    qc = useQueryClient(),
    { user } = useAuth(),
    [n, setN] = useState(1)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.event(id),
  })
  usePageTitle(data?.data.name ?? 'Event')
  const book = useMutation({
    mutationFn: () => api.book(data!.data.id, n),
    onSuccess: (r) => {
      qc.invalidateQueries()
      nav(`/bookings/${r.data.id}/confirmed`, { state: r.data })
    },
  })
  if (isLoading)
    return (
      <div className="mx-auto max-w-6xl px-4 pt-24">
        <Loading rows={3} />
      </div>
    )
  if (error || !data)
    return (
      <div className="mx-auto max-w-6xl px-4 pt-24">
        <ErrorState message={(error as Error)?.message ?? 'Event not found'} retry={refetch} />
      </div>
    )
  const e = data.data,
    canon = eventPath(e)
  // Old UUID links and edited names redirect to the clean URL.
  if (decodeURIComponent(loc.pathname) !== canon) return <Navigate to={canon} replace />
  const s = stock(e),
    blocked = started(e)
      ? 'This event has already started.'
      : e.availableSeats === 0
        ? 'This event is sold out.'
        : null,
    max = Math.min(10, e.availableSeats),
    p = parts(e.dateTime),
    filled = Math.round(((e.totalSeats - e.availableSeats) / e.totalSeats) * 100),
    step = 'btn btn-ghost size-12 px-0 heading-5 disabled:opacity-30'
  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-24">
          <Link
            to="/events"
            className="inline-flex items-center gap-1 body-4 text-ink-2 transition-colors duration-300 ease-base hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-4" /> All events
          </Link>
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-[1fr_20rem]">
            <div>
              <span className="inline-block rounded-full bg-cobalt/10 px-3 py-1 body-4 text-cobalt">
                {e.category}
              </span>
              <h1 className="mt-4 max-w-[18ch] heading-3 sm:heading-2 lg:heading-1">
                {e.name}
              </h1>
              <dl className="mt-6 flex flex-wrap gap-3 body-6 sm:body-3">
                {[
                  [CalendarDays, 'Date', p.full.split(' at ')[0]],
                  [Clock, 'Time', p.time],
                  [MapPin, 'Venue', e.venue],
                ].map(([I, k, v]) => {
                  const Icon = I as typeof Clock
                  return (
                    <div
                      key={k as string}
                      className="flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2"
                    >
                      <Icon aria-hidden className="size-4 shrink-0 text-cobalt" />
                      <dt className="sr-only">{k as string}</dt>
                      <dd className="body-1">{v as string}</dd>
                    </div>
                  )
                })}
              </dl>
            </div>
            <Poster
              code={e.eventCode}
              name={e.name}
              src={e.imageUrl}
              className="hidden aspect-[4/5] max-h-72 w-full rounded-2xl shadow-lift lg:block"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_23rem]">
        <article className="space-y-10">
          <section>
            <h2 className="heading-5">About this event</h2>
            <p className="mt-3 max-w-[62ch] title-2 text-ink-2">
              {e.description || 'The organiser has not added a description yet.'}
            </p>
          </section>
          <section>
            <h2 className="heading-5">Good to know</h2>
            <ul className="mt-4 grid max-w-xl gap-3 sm:grid-cols-2">
              {[
                [Hash, 'Event code', e.eventCode],
                [MapPin, 'Venue', e.venue],
                [CalendarDays, 'Capacity', `${e.totalSeats} seats`],
                [Clock, 'Seats left', `${e.availableSeats} of ${e.totalSeats}`],
              ].map(([I, k, v]) => {
                const Icon = I as typeof Clock
                return (
                  <li
                    key={k as string}
                    className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4"
                  >
                    <Icon aria-hidden className="size-5 shrink-0 text-cobalt" />
                    <div className="min-w-0">
                      <p className="caption-5 text-ink-2">{k as string}</p>
                      <p className="truncate body-1">{v as string}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </article>

        <aside className="relative self-start rounded-2xl bg-surface shadow-lift lg:sticky lg:top-24">
          <div className="p-6">
            <p className="body-6 text-ink-2">Price per ticket</p>
            <p className="heading-3">{money(e.ticketPrice)}</p>
            <div
              role="img"
              aria-label={`${filled}% of seats booked`}
              className="mt-4 h-2 overflow-hidden rounded-full bg-line"
            >
              <motion.div
                className="h-full origin-left rounded-full bg-cobalt"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.max(filled, 3) / 100 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className={`mt-2 body-4 ${s.tone}`}>{s.label}</p>
          </div>
          <div className="relative border-t-2 border-dashed border-line">
            <span aria-hidden className="absolute -left-3 -top-3.5 size-6 rounded-full bg-paper" />
            <span aria-hidden className="absolute -right-3 -top-3.5 size-6 rounded-full bg-paper" />
          </div>
          <div className="space-y-4 p-6">
            <div>
              <span id="qty" className="body-4">
                Tickets
              </span>
              <div role="group" aria-labelledby="qty" className="mt-2 flex items-center gap-4">
                <button
                  className={step}
                  aria-label="Fewer tickets"
                  disabled={!!blocked || n <= 1}
                  onClick={() => setN(n - 1)}
                >
                  <span aria-hidden>−</span>
                </button>
                <output aria-live="polite" className="w-10 text-center heading-3">
                  {n}
                </output>
                <button
                  className={step}
                  aria-label="More tickets"
                  disabled={!!blocked || n >= max}
                  onClick={() => setN(n + 1)}
                >
                  <span aria-hidden>+</span>
                </button>
              </div>
              {!blocked && <p className="mt-2 caption-5 text-ink-2">Up to {max} per booking.</p>}
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <span>Total</span>
              <strong className="heading-5">{money(Number(e.ticketPrice) * n)}</strong>
            </div>
            {book.error && (
              <p role="alert" className="body-6 text-brick">
                {(book.error as ApiError).message}
              </p>
            )}
            {blocked && <p className="body-6 text-ink-2">{blocked}</p>}
            {user ? (
              <button
                className="btn btn-primary h-12 w-full"
                disabled={!!blocked || book.isPending}
                onClick={() => book.mutate()}
              >
                {book.isPending ? 'Booking…' : 'Book tickets'}
              </button>
            ) : (
              <Link to="/login" state={{ from: canon }} className="btn btn-primary h-12 w-full">
                Log in to book
              </Link>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
