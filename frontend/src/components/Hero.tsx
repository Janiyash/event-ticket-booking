import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, CalendarBlank, CaretLeft, CaretRight, MapPin } from '@phosphor-icons/react'
import type { Event } from '../services/api'
import { Poster } from './Poster'
import { BookButton } from './BookButton'
import { EASE } from './Reveal'
import { money, parts, eventPath } from '../utils/format'

/** Primary action, repeated in the final section so the page asks for one thing only. */
export const PrimaryCta = ({ className = '' }: { className?: string }) => (
  <Link to="/events" className={`btn btn-primary button-lg group ${className}`}>
    Browse upcoming events
    <ArrowRight
      aria-hidden
      weight="bold"
      className="size-5 transition-transform duration-500 ease-base group-hover:translate-x-1"
    />
  </Link>
)

export function Hero({
  events,
  total,
  locked = false,
}: {
  events: Event[]
  total?: number
  locked?: boolean
}) {
  const [i, setI] = useState(0),
    [pause, setPause] = useState(false),
    n = events.length
  const mx = useMotionValue(0),
    my = useMotionValue(0),
    rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 }),
    ry = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), { stiffness: 120, damping: 18 })
  useEffect(() => {
    if (n < 2 || pause) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000)
    return () => clearInterval(t)
  }, [n, pause])
  const e = events[i % Math.max(n, 1)],
    p = e && parts(e.dateTime)
  const lines = ['Book live events', 'with real seat counts.']
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-24 lg:grid-cols-[1fr_26rem] lg:pt-24">
        <div>
          <h1 className="heading-3 sm:heading-2 lg:heading-1 max-w-[680px]">
            {lines.map((l, k) => (
              <motion.span
                key={l}
                className="hero-title block"
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + k * 0.12, duration: 0.8, ease: EASE }}
              >
                {l}
              </motion.span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8, ease: EASE }}
            className="title-2 mt-6 max-w-[680px] text-ink-2"
          >
            Browse upcoming music, sport, theatre and comedy. See exactly how many seats are left,
            choose your tickets and get a confirmed booking in one step.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8, ease: EASE }}
            className="mt-8 flex flex-col gap-3"
          >
            <div>
              <PrimaryCta />
            </div>
            <p className="body-6 text-ink-2">
              {typeof total === 'number'
                ? `${total} ${total === 1 ? 'event' : 'events'} on sale now. Cancel any time before an event starts.`
                : 'Cancel any time before an event starts.'}
            </p>
          </motion.div>
        </div>

        <div
          style={{ perspective: 1000 }}
          onMouseEnter={() => setPause(true)}
          onMouseLeave={() => {
            setPause(false)
            mx.set(0)
            my.set(0)
          }}
          onMouseMove={(ev) => {
            const r = ev.currentTarget.getBoundingClientRect()
            mx.set((ev.clientX - r.left) / r.width - 0.5)
            my.set((ev.clientY - r.top) / r.height - 0.5)
          }}
        >
          <motion.div
            style={{ rotateX: rx, rotateY: ry }}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.9, ease: EASE }}
            className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
          >
            {e ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={e.id}
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={{ duration: 0.4, ease: EASE }}
                >
                  <Poster code={e.eventCode} name={e.name} src={e.imageUrl} className="h-48 w-full" />
                  <div className="relative border-t-2 border-dashed border-line p-4">
                    <span aria-hidden className="absolute -left-3 -top-3 size-6 rounded-full bg-paper" />
                    <span aria-hidden className="absolute -right-3 -top-3 size-6 rounded-full bg-paper" />
                    <p className="caption-3 text-flare">Next up in {e.category}</p>
                    <h2 className="heading-5 mt-1">{e.name}</h2>
                    <p className="body-6 mt-3 flex items-center gap-2 text-ink-2">
                      <MapPin aria-hidden weight="bold" className="size-4 text-cobalt" />
                      {e.venue}
                    </p>
                    <p className="body-6 mt-1 flex items-center gap-2 text-ink-2">
                      <CalendarBlank aria-hidden weight="bold" className="size-4 text-cobalt" />
                      {p.wk} {p.day} {p.mon}, {p.time}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="heading-5">{money(e.ticketPrice)}</span>
                      <BookButton e={e} label="Book tickets" />
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="p-8">
                <p className="heading-5">Your next night out</p>
                <p className="body-3 mt-2 text-ink-2">
                  {locked
                    ? 'Log in to see what is on next.'
                    : 'The first events appear on this ticket as soon as they are published.'}
                </p>
              </div>
            )}
          </motion.div>
          {n > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-2">
                {events.map((x, k) => (
                  <button
                    key={x.id}
                    aria-label={`Show ${x.name}`}
                    aria-current={k === i}
                    onClick={() => setI(k)}
                    className={`h-2 w-6 origin-left rounded-full transition-colors duration-300 ease-base ${
                      k === i ? 'bg-ink' : 'bg-line hover:bg-ink-2'
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  aria-label="Previous event"
                  className="grid size-10 place-items-center rounded-lg border border-line bg-surface transition-colors duration-300 ease-base hover:border-ink active:scale-[0.98]"
                  onClick={() => setI((i - 1 + n) % n)}
                >
                  <CaretLeft aria-hidden weight="bold" className="size-4" />
                </button>
                <button
                  aria-label="Next event"
                  className="grid size-10 place-items-center rounded-lg border border-line bg-surface transition-colors duration-300 ease-base hover:border-ink active:scale-[0.98]"
                  onClick={() => setI((i + 1) % n)}
                >
                  <CaretRight aria-hidden weight="bold" className="size-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
