import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { EASE } from './Reveal'

/** Page opener: flat surface, strong title, optional intro and controls. */
export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children?: ReactNode
}) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:pt-16">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="heading-3 sm:heading-2 max-w-[680px]"
        >
          {title}
        </motion.h1>
        {intro && (
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
            className="title-2 mt-4 max-w-[680px] text-ink-2"
          >
            {intro}
          </motion.p>
        )}
        {children}
      </div>
    </div>
  )
}
