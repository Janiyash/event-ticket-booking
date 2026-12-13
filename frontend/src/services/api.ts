export type Event = {
  id: string
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  ticketPrice: string
  totalSeats: number
  availableSeats: number
  description?: string | null
  imageUrl?: string | null
}
export type Booking = {
  id: string
  tickets: number
  totalPrice: string
  bookingDate: string
  status: 'CONFIRMED' | 'CANCELLED'
  event: Event
}
export type EventInput = {
  eventCode: string
  name: string
  venue: string
  category: string
  description?: string | null
  imageUrl?: string | null
  dateTime: string
  ticketPrice: number
  totalSeats: number
}
export type Page<T> = { data: T[]; meta: { page: number; pageSize: number; total: number } }
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message)
  }
}
const KEY = 'sh_token'
export const SIGNED_OUT = 'sh:signed-out'
export const token = {
  get: () => localStorage.getItem(KEY),
  set: (t: string) => localStorage.setItem(KEY, t),
  clear: () => localStorage.removeItem(KEY),
}
async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const t = token.get()
  const res = await fetch('/api' + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...init.headers,
    },
  })
  const body = await res.json().catch(() => ({}))
  // an expired or revoked session: forget it, so the app asks the person to log in again
  if (res.status === 401 && t) {
    token.clear()
    localStorage.removeItem('sh_user')
    window.dispatchEvent(new Event(SIGNED_OUT))
  }
  if (!res.ok)
    throw new ApiError(
      res.status,
      body.error?.message ?? body.message ?? 'Something went wrong. Try again.',
      body.error?.fields,
    )
  return body as T
}
const qs = (p: Record<string, unknown>) => {
  const s = new URLSearchParams()
  Object.entries(p).forEach(([k, v]) => v !== '' && v != null && s.set(k, String(v)))
  const x = s.toString()
  return x ? '?' + x : ''
}
export const api = {
  register: (b: { name: string; email: string; password: string }) =>
    req<{ data: { token: string; user: User } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  login: (b: { email: string; password: string }) =>
    req<{ data: { token: string; user: User } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  updateProfile: (b: { name: string; email: string; currentPassword?: string }) =>
    req<{ data: User }>('/auth/me', { method: 'PATCH', body: JSON.stringify(b) }),
  changePassword: (b: { currentPassword: string; newPassword: string }) =>
    req<unknown>('/auth/me/password', { method: 'PUT', body: JSON.stringify(b) }),
  events: (p: Record<string, unknown>) => req<Page<Event>>('/events/search' + qs(p)),
  event: (id: string) => req<{ data: Event }>('/events/' + id),
  book: (id: string, tickets: number) =>
    req<{ data: Booking }>(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),
  myBookings: () => req<{ data: Booking[] }>('/bookings/me'),
  adminEvents: (p: Record<string, unknown>) =>
    req<Page<Event>>('/events/search' + qs({ ...p, includePast: true })),
  createEvent: (b: EventInput) =>
    req<{ data: Event }>('/events', { method: 'POST', body: JSON.stringify(b) }),
  updateEvent: (id: string, b: Partial<EventInput>) =>
    req<{ data: Event }>('/events/' + id, { method: 'PUT', body: JSON.stringify(b) }),
  deleteEvent: (id: string) => req<unknown>('/events/' + id, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    req<{ data: Event }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),
  cancel: (id: string) => req<{ data: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
}
export type User = { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }
