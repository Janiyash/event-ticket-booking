import { useNavigate } from 'react-router-dom'
import type { Event } from '../services/api'
import { eventPath, started } from '../utils/format'

/** Opens the event, where the number of tickets is chosen. Disabled once it cannot be booked. */
export function BookButton({ e, label = 'Book' }: { e: Event; label?: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      className="btn btn-dark button-sm relative z-10 disabled:opacity-40"
      aria-label={`Book ${e.name}`}
      disabled={e.availableSeats === 0 || started(e)}
      onClick={() => navigate(eventPath(e))}
    >
      {label}
    </button>
  )
}
