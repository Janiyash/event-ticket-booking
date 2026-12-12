/** First letters of the first and last name, e.g. "Asha Patel" gives AP. */
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid place-items-center shrink-0 rounded-full bg-cobalt font-semibold text-white ${
        large ? 'size-16 text-xl' : 'size-10 text-sm'
      }`}
    >
      {initials(name)}
    </span>
  )
}
