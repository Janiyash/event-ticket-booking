import type { Event } from '../services/api'
export const money = (v: string | number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(v))
export const parts = (iso: string) => {
  const d = new Date(iso)
  return {
    day: d.toLocaleDateString('en-GB', { day: '2-digit' }),
    mon: d.toLocaleDateString('en-GB', { month: 'short' }),
    wk: d.toLocaleDateString('en-GB', { weekday: 'short' }),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    full: d.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' }),
  }
}
export const started = (e: Event) => new Date(e.dateTime).getTime() <= Date.now()
export const stock = (e: Event) =>
  started(e)
    ? { label: 'Started', tone: 'text-ink-2' }
    : e.availableSeats === 0
      ? { label: 'Sold out', tone: 'text-brick' }
      : e.availableSeats <= 20
        ? { label: `${e.availableSeats} left`, tone: 'text-amber' }
        : { label: `${e.availableSeats} seats`, tone: 'text-pine' }
/** Readable event URL, e.g. /events/cmd-9009/improv-night-anything-goes */
export const eventPath = (e: Pick<Event, 'eventCode' | 'name'>) =>
  `/events/${e.eventCode.toLowerCase()}/${
    e.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'event'
  }`
