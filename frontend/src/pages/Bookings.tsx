import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from '@phosphor-icons/react'
import { api, type Booking } from '../services/api'
import { PageHeader } from '../components/PageHeader'
import { Loading, ErrorState, Empty } from '../components/States'
import { money, parts, started, eventPath } from '../utils/format'
import { usePageTitle } from '../utils/title'
type Tab = 'all' | 'upcoming' | 'past' | 'cancelled'
const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
  ['cancelled', 'Cancelled'],
]
const kind = (b: Booking): Exclude<Tab, 'all'> =>
  b.status === 'CANCELLED' ? 'cancelled' : started(b.event) ? 'past' : 'upcoming'

/** "Today", "Tomorrow", "In 5 days" for upcoming events. */
function countdown(iso: string) {
  const days = Math.floor((new Date(iso).getTime() - Date.now()) / 864e5)
  if (days <= 0) return 'Today'
  return days === 1 ? 'Tomorrow' : `In ${days} days`
}

/** Decorative barcode drawn from the booking ID, so every ticket looks different. */
const Barcode = ({ id }: { id: string }) => (
  <div aria-hidden className="flex h-10 items-stretch gap-0.5">
    {[...id.replace(/-/g, '')].slice(0, 24).map((c, i) => (
      <span key={i} className="bg-ink" style={{ width: 1 + (c.charCodeAt(0) % 3) }} />
    ))}
  </div>
)

export function Bookings() {
  usePageTitle('My bookings')
  const qc = useQueryClient()
  const [asking, setAsking] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('all')
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['bookings'],
    queryFn: api.myBookings,
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api.cancel(id),
    onSuccess: () => {
      setAsking(null)
      qc.invalidateQueries()
    },
  })
  const all = data?.data ?? []
  const count = (t: Tab) => (t === 'all' ? all.length : all.filter((b) => kind(b) === t).length)
  const live = all.filter((b) => b.status === 'CONFIRMED')
  const stats = [
    ['Upcoming', String(count('upcoming'))],
    ['Tickets booked', String(live.reduce((n, b) => n + b.tickets, 0))],
    ['Total spent', money(live.reduce((n, b) => n + Number(b.totalPrice), 0))],
  ]
  const shown = tab === 'all' ? all : all.filter((b) => kind(b) === tab)
  return (
    <>
      <PageHeader title="My bookings" intro="Your tickets, in one place.">
        {all.length > 0 && (
          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {stats.map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-paper px-4 py-3">
                <dt className="caption-5 text-ink-2">{k}</dt>
                <dd className="mt-1 heading-5">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </PageHeader>
      <div className="mx-auto max-w-4xl px-4 py-8">
        {isLoading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={(error as Error).message} retry={refetch} />
        ) : !all.length ? (
          <Empty
            title="No bookings yet"
            hint="Tickets you book will be listed here."
            action={
              <Link className="btn btn-primary" to="/events">
                Browse events
              </Link>
            }
          />
        ) : (
          <>
            <div role="group" aria-label="Filter bookings" className="mb-6 flex flex-wrap gap-2">
              {TABS.map(([t, label]) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                  className={`h-10 rounded-full border px-4 body-4 transition-colors duration-300 ease-base ${
                    tab === t
                      ? 'border-cobalt bg-cobalt text-white'
                      : 'border-line bg-surface hover:border-ink'
                  }`}
                >
                  {label}
                  <span className="ml-2 opacity-70">{count(t)}</span>
                </button>
              ))}
            </div>
            {!shown.length && <Empty title="Nothing here" hint="No bookings in this group." />}
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {shown.map((b) => {
                  const p = parts(b.event.dateTime),
                    k = kind(b),
                    can = k === 'upcoming'
                  return (
                    <motion.li
                      key={b.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: k === 'cancelled' ? 0.7 : 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      whileHover={{ y: -3 }}
                      className="grid overflow-hidden rounded-2xl bg-surface shadow-lift sm:grid-cols-[7rem_1fr_13rem]"
                    >
                      <div
                        className={`flex items-center justify-between gap-1 px-4 py-4 sm:flex-col sm:justify-center ${can ? 'bg-cobalt text-white' : 'bg-line/60 text-ink-2'}`}
                      >
                        <span className="body-4">{p.wk}</span>
                        <span className="heading-3">{p.day}</span>
                        <span className="body-4">{p.mon}</span>
                      </div>
                      <div className="min-w-0 border-dashed border-line p-4 sm:border-r-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="title-1">
                            <Link to={eventPath(b.event)} className="hover:text-cobalt">
                              {b.event.name}
                            </Link>
                          </h2>
                          <span
                            className={`rounded-full px-2 py-0.5 caption-3 ${b.status === 'CONFIRMED' ? 'bg-pine/10 text-pine' : 'bg-line text-ink-2'}`}
                          >
                            {b.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                          </span>
                          {can && (
                            <span className="rounded-full bg-flare/10 px-2 py-0.5 caption-3 text-flare">
                              {countdown(b.event.dateTime)}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 body-6 text-ink-2">
                          {p.full}, {b.event.venue}
                        </p>
                        <p className="mt-3 body-6">
                          {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'},{' '}
                          {money(b.totalPrice)}. Booked{' '}
                          {new Date(b.bookingDate).toLocaleDateString('en-GB')}.
                        </p>
                      </div>
                      <div className="flex flex-col justify-between gap-3 p-4">
                        <div>
                          <Barcode id={b.id} />
                          <p className="mt-1 font-mono caption-5 text-ink-2">
                            Booking ID {b.id.slice(0, 8)}
                          </p>
                        </div>
                        {can && asking === b.id ? (
                          <div className="space-y-2">
                            <p className="body-6">Your tickets go back on sale.</p>
                            <div className="flex gap-2">
                              <button
                                className="btn h-10 flex-1 bg-brick px-2 text-white"
                                disabled={cancel.isPending}
                                onClick={() => cancel.mutate(b.id)}
                              >
                                {cancel.isPending ? 'Cancelling…' : 'Yes, cancel'}
                              </button>
                              <button
                                className="btn btn-ghost h-10 px-3"
                                onClick={() => setAsking(null)}
                              >
                                Keep booking
                              </button>
                            </div>
                          </div>
                        ) : can ? (
                          <button className="btn btn-ghost h-10" onClick={() => setAsking(b.id)}>
                            Cancel booking
                          </button>
                        ) : (
                          <span className="body-6 text-ink-2">
                            {b.status === 'CANCELLED' ? 'Cancelled' : 'Event has started'}
                          </span>
                        )}
                      </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </>
        )}
        {cancel.error && (
          <p role="alert" className="mt-4 text-brick">
            {(cancel.error as Error).message}
          </p>
        )}
      </div>
    </>
  )
}
export function Confirmation() {
  usePageTitle('Booking confirmed')
  const b = useLocation().state as Booking | null,
    { id } = useParams()
  return (
    <div className="mx-auto max-w-xl px-4 pt-24 text-center">
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="mx-auto size-16 rounded-full bg-pine text-white grid place-items-center"
      >
        <Check aria-hidden />
      </motion.div>
      <h1 className="heading-3 mt-6">You're booked</h1>
      {b ? (
        <p className="mt-3 text-ink-2">
          {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'} for {b.event.name},{' '}
          {money(b.totalPrice)}. Booking ID {b.id.slice(0, 8)}.
        </p>
      ) : (
        <p className="mt-3 text-ink-2">Booking {id?.slice(0, 8)} is confirmed.</p>
      )}
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/bookings" className="btn btn-primary">
          View my bookings
        </Link>
        <Link to="/events" className="btn btn-ghost">
          Keep browsing
        </Link>
      </div>
    </div>
  )
}
