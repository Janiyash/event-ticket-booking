import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Events from '../pages/Events'
import { AdminEvents } from '../pages/Admin'
import { ev, login, renderAt } from './utils'
import { api } from '../services/api'
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { events: vi.fn(), adminEvents: vi.fn(), addSeats: vi.fn(), deleteEvent: vi.fn() },
}))
const page = (data: any[]) => ({ data, meta: { page: 1, pageSize: 10, total: data.length } })
describe('Events listing', () => {
  it('renders events with price and seats left, and flags sold out', async () => {
    vi.mocked(api.events).mockResolvedValue(
      page([ev({ name: 'Jazz Evening' }), ev({ id: 'e2', name: 'Gone Show', availableSeats: 0 })]),
    )
    renderAt(<Events />, '/events', '/events')
    expect(await screen.findByText('Jazz Evening')).toBeInTheDocument()
    expect(screen.getByText('Sold out')).toBeInTheDocument()
  })
  it('sends the typed filter to the API', async () => {
    vi.mocked(api.events).mockResolvedValue(page([ev()]))
    renderAt(<Events />, '/events', '/events')
    await screen.findByText('Rock Night')
    await userEvent.type(screen.getByLabelText('Venue'), 'Palace{Enter}')
    await vi.waitFor(() =>
      expect(api.events).toHaveBeenLastCalledWith(expect.objectContaining({ venue: 'Palace' })),
    )
  })
  it('shows the empty-results state', async () => {
    vi.mocked(api.events).mockResolvedValue(page([]))
    renderAt(<Events />, '/events', '/events')
    expect(await screen.findByText('No events match')).toBeInTheDocument()
  })
  it('shows an error state with a retry button', async () => {
    vi.mocked(api.events).mockRejectedValue(new Error('Boom'))
    renderAt(<Events />, '/events', '/events')
    expect(await screen.findByRole('alert')).toHaveTextContent('Boom')
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })
})
describe('Admin events table', () => {
  beforeEach(() => login({ id: 'a', name: 'Admin', email: 'a@x.co', role: 'ADMIN' }))
  it('adds seats to an event', async () => {
    vi.mocked(api.adminEvents).mockResolvedValue(page([ev()]))
    vi.mocked(api.addSeats).mockResolvedValue({ data: ev() })
    renderAt(<AdminEvents />, '/admin', '/admin')
    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }))
    const n = screen.getByLabelText('Seats to add')
    await userEvent.clear(n)
    await userEvent.type(n, '25')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    await vi.waitFor(() => expect(api.addSeats).toHaveBeenCalledWith('e1', 25))
  })
  it('needs a second click to delete', async () => {
    vi.mocked(api.adminEvents).mockResolvedValue(page([ev()]))
    vi.mocked(api.deleteEvent).mockResolvedValue({})
    renderAt(<AdminEvents />, '/admin', '/admin')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
    expect(api.deleteEvent).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete Rock Night' }))
    await vi.waitFor(() => expect(api.deleteEvent).toHaveBeenCalledWith('e1'))
  })
  it('shows why a delete was refused', async () => {
    vi.mocked(api.adminEvents).mockResolvedValue(page([ev()]))
    vi.mocked(api.deleteEvent).mockRejectedValue(
      new Error('This event has bookings and cannot be deleted.'),
    )
    renderAt(<AdminEvents />, '/admin', '/admin')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
    await userEvent.click(screen.getByRole('button', { name: /confirm delete/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('cannot be deleted')
  })
  it('searches and filters the admin list in the browser', async () => {
    vi.mocked(api.adminEvents).mockResolvedValue(
      page([ev(), ev({ id: 'e2', eventCode: 'JAZZ-2', name: 'Jazz Evening', availableSeats: 0 })]),
    )
    renderAt(<AdminEvents />, '/admin', '/admin')
    await screen.findByText('Rock Night')
    await userEvent.click(screen.getByRole('button', { name: /^Sold out/ }))
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument()
    expect(screen.queryByText('Rock Night')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^All/ }))
    await userEvent.type(screen.getByLabelText('Search events'), 'rock')
    expect(screen.getByText('Rock Night')).toBeInTheDocument()
    expect(screen.queryByText('Jazz Evening')).not.toBeInTheDocument()
  })
})
