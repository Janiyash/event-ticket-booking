import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'

/** Counts from 0 to `value` once, when scrolled into view. Shows the final value if motion is off. */
export function CountUp({ value, format = (n: number) => String(n) }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const still =
    typeof IntersectionObserver === 'undefined' ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [n, setN] = useState(still ? value : 0)
  useEffect(() => {
    if (still) {
      setN(value)
      return
    }
    const el = ref.current
    if (!el) return
    let stop: { stop: () => void } | undefined
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return
      io.disconnect()
      stop = animate(0, value, {
        duration: 1.4,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: (v) => setN(Math.round(v)),
      })
    })
    io.observe(el)
    return () => {
      io.disconnect()
      stop?.stop()
    }
  }, [value, still])
  return <span ref={ref}>{format(n)}</span>
}
