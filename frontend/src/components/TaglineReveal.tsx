import { useEffect, useRef, useState } from 'react'

/**
 * Large type section. Words start muted and switch to full colour one at a time as each crosses
 * a trigger line 70% down the viewport. Uses one IntersectionObserver per word, no scroll listener.
 */
export function TaglineReveal({ text }: { text: string }) {
  const words = text.split(' ')
  const refs = useRef<(HTMLSpanElement | null)[]>([])
  const reduce =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canObserve = typeof IntersectionObserver !== 'undefined'
  const [on, setOn] = useState<boolean[]>(() => words.map(() => reduce || !canObserve))

  useEffect(() => {
    if (reduce || !canObserve) return
    const io = new IntersectionObserver(
      (entries) => {
        setOn((prev) => {
          const next = [...prev]
          for (const e of entries) {
            const i = Number((e.target as HTMLElement).dataset.i)
            const line = e.rootBounds ? e.rootBounds.bottom : window.innerHeight * 0.7
            next[i] = e.boundingClientRect.top < line
          }
          return next
        })
      },
      { rootMargin: '0px 0px -30% 0px', threshold: 0 },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [reduce, canObserve])

  return (
    <section aria-label="Our promise" className="mx-auto max-w-6xl px-4 py-24">
      <p className="heading-3 sm:heading-2 max-w-[680px]">
        {words.map((w, i) => (
          <span
            key={i}
            ref={(el) => {
              refs.current[i] = el
            }}
            data-i={i}
            className={`inline-block transition-opacity duration-500 ease-base ${
              on[i] ? 'opacity-100' : 'opacity-30'
            }`}
          >
            {w}
            {i < words.length - 1 ? '\u00a0' : ''}
          </span>
        ))}
      </p>
    </section>
  )
}
