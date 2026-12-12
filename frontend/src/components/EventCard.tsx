import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, MapPin } from '@phosphor-icons/react'
import type { Event } from '../services/api'
import { Poster } from './Poster'
import { money, parts, stock, eventPath } from '../utils/format'
export function EventCard({ e }: { e: Event }) {
  const p = parts(e.dateTime),
    s = stock(e)
  return (
    <motion.li
      whileHover={{ y: -6 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={eventPath(e)}
        className="group relative block h-full overflow-hidden rounded-2xl border border-line bg-surface shadow-lift transition-shadow duration-500 ease-base hover:shadow-xl"
      >
        <div className="relative h-40 overflow-hidden">
          <Poster
            code={e.eventCode}
            name={e.name}
            src={e.imageUrl}
            className="size-full transition-transform duration-500 group-hover:scale-110 ease-base"
          />
          <span className="absolute left-3 top-3 rounded-sm bg-surface px-2 py-1 caption-3 text-ink">
            {e.category}
          </span>
        </div>
        <span
          aria-hidden
          className="absolute -left-2 top-40 size-4 -translate-y-1/2 rounded-full border border-line bg-paper"
        />
        <span
          aria-hidden
          className="absolute -right-2 top-40 size-4 -translate-y-1/2 rounded-full border border-line bg-paper"
        />
        <div className="grid grid-cols-[3.75rem_1fr] border-t-2 border-dashed border-line">
          <div className="flex flex-col items-center justify-center border-r-2 border-dashed border-line py-4">
            <span className="heading-4">{p.day}</span>
            <span className="caption-3 text-flare">{p.mon}</span>
          </div>
          <div className="min-w-0 p-4">
            <h3 className="truncate title-1">{e.name}</h3>
            <p className="mt-1 flex items-center gap-1 truncate body-6 text-ink-2">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              {e.venue}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="body-1">{money(e.ticketPrice)}</span>
              <span className={`body-4 ${s.tone}`}>{s.label}</span>
              <span
                aria-hidden
                className="grid size-8 place-items-center rounded-full bg-ink text-white transition-colors group-hover:bg-flare duration-300 ease-base"
              >
                <ArrowUpRight className="size-4" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.li>
  )
}
