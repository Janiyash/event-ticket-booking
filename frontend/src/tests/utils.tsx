import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../context/auth'
import type { Booking, Event, User } from '../services/api'
export const ev = (o: Partial<Event> = {}): Event => ({
  id: 'e1',
  eventCode: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Palace Grounds',
  category: 'Music',
  dateTime: new Date(Date.now() + 864e5 * 5).toISOString(),
  ticketPrice: '500.00',
  totalSeats: 100,
  availableSeats: 50,
  ...o,
})
export const booking = (o: Partial<Booking> = {}): Booking => ({
  id: 'b1234567-aaaa',
  tickets: 2,
  totalPrice: '1000.00',
  bookingDate: new Date().toISOString(),
  status: 'CONFIRMED',
  event: ev(),
  ...o,
})
export function login(user: User) {
  localStorage.setItem('sh_token', 't')
  localStorage.setItem('sh_user', JSON.stringify(user))
}
export function renderAt(ui: React.ReactNode, path = '/', route = '/') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={route} element={ui} />
            <Route path="*" element={<p>elsewhere</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}
