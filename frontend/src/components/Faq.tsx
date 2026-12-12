import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from '@phosphor-icons/react'
import { EASE } from './Reveal'

export type QA = { q: string; a: string }

export function Faq({ items }: { items: QA[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <li key={it.q}>
            <h3>
              <button
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 p-4 text-left title-2 transition-colors duration-300 ease-base hover:bg-paper sm:p-6"
              >
                {it.q}
                <Plus
                  aria-hidden
                  weight="bold"
                  className={`size-5 shrink-0 text-cobalt transition-transform duration-500 ease-base ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-${i}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <p className="body-3 max-w-[680px] px-4 pb-4 text-ink-2 sm:px-6 sm:pb-6">{it.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        )
      })}
    </ul>
  )
}
