import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import Home from '../pages/Home'
import Events from '../pages/Events'
import EventDetail from '../pages/EventDetail'
import { api } from '../services/api'
import { ev, login, renderAt } from './utils'

const real = await vi.importActual<typeof import('../services/api')>('../services/api')
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { events: vi.fn(), event: vi.fn() },
}))

const user = { id: 'u1', name: 'Asha Patel', email: 'asha@example.com', role: 'USER' as const }
const page = (data: ReturnType<typeof ev>[]) => ({
  data,
  meta: { page: 1, pageSize: 10, total: data.length },
})
beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

describe('Events need an account', () => {
  it('sends a visitor who opens the events page to log in', async () => {
    vi.mocked(api.events).mockResolvedValue(page([ev()]))
    window.history.pushState({}, '', '/events')
    render(<App />)
    await vi.waitFor(() => expect(window.location.pathname).toBe('/login'))
  })
  it('asks visitors on the home page to log in, without requesting events', () => {
    renderAt(<Home />)
    expect(screen.getByRole('heading', { name: 'Log in to browse events' })).toBeInTheDocument()
    expect(api.events).not.toHaveBeenCalled()
  })
  it('signs out when the server rejects the session', async () => {
    login(user)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    await expect(real.api.myBookings()).rejects.toThrow()
    expect(localStorage.getItem('sh_token')).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('Book button on each event', () => {
  beforeEach(() => login(user))
  it('opens the event so the number of tickets can be chosen', async () => {
    vi.mocked(api.events).mockResolvedValue(page([ev({ name: 'Jazz Evening' })]))
    renderAt(<Events />, '/events', '/events')
    await userEvent.click(await screen.findByRole('button', { name: 'Book Jazz Evening' }))
    expect(screen.getByText('elsewhere')).toBeInTheDocument()
  })
  it('is disabled for sold out and started events', async () => {
    vi.mocked(api.events).mockResolvedValue(
      page([
        ev({ name: 'Gone Show', availableSeats: 0 }),
        ev({ id: 'e2', name: 'Old Show', dateTime: new Date(Date.now() - 36e5).toISOString() }),
      ]),
    )
    renderAt(<Events />, '/events', '/events')
    expect(await screen.findByRole('button', { name: 'Book Gone Show' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Book Old Show' })).toBeDisabled()
  })
  it('lets the quantity go past ten when seats allow', async () => {
    vi.mocked(api.event).mockResolvedValue({ data: ev({ availableSeats: 50 }) })
    renderAt(<EventDetail />, '/events/e1', '/events/:id/:slug?')
    const more = await screen.findByRole('button', { name: 'More tickets' })
    for (let i = 0; i < 11; i++) await userEvent.click(more)
    expect(screen.getByRole('status')).toHaveTextContent('12')
  })
})
