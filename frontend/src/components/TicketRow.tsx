import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { Event } from '../services/api'
import { money, parts, stock, eventPath } from '../utils/format'
export function TicketRow({ e, i = 0 }: { e: Event; i?: number }) {
  const p = parts(e.dateTime),
    s = stock(e)
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 8) * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={eventPath(e)}
        className="group grid grid-cols-[4.5rem_1fr] sm:grid-cols-[5.5rem_1fr_auto] items-stretch bg-surface rounded-2xl shadow-lift transition-transform hover:-translate-y-0.5 duration-500 ease-base"
      >
        <div className="flex flex-col items-center justify-center border-r border-dashed border-line py-4 text-center">
          <span className="caption-3 text-ink-2">{p.wk}</span>
          <span className="heading-4">{p.day}</span>
          <span className="body-4">{p.mon}</span>
        </div>
        <div className="p-4 min-w-0">
          <h3 className="title-2 sm:title-1 truncate group-hover:text-cobalt">{e.name}</h3>
          <p className="text-ink-2 body-6 truncate">
            {e.venue}, {p.time}, {e.category}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 flex sm:flex-col justify-between sm:justify-center sm:items-end gap-1 px-4 pb-4 sm:py-4 sm:text-right">
          <span className="body-1">{money(e.ticketPrice)}</span>
          <span className={`body-4 ${s.tone}`}>{s.label}</span>
        </div>
      </Link>
    </motion.li>
  )
}
