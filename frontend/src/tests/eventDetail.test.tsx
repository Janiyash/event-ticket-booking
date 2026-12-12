import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import EventDetail from '../pages/EventDetail'
import { ev, login, renderAt, booking } from './utils'
import { api, ApiError } from '../services/api'
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { event: vi.fn(), book: vi.fn() },
}))
const show = (e: ReturnType<typeof ev>) => {
  vi.mocked(api.event).mockResolvedValue({ data: e })
  renderAt(<EventDetail />, '/events/e1', '/events/:id/:slug?')
}
const user = { id: 'u1', name: 'Asha', email: 'a@b.co', role: 'USER' as const }
describe('Event details booking panel', () => {
  beforeEach(() => login(user))
  it('updates the total as the ticket quantity changes', async () => {
    show(ev({ ticketPrice: '500.00' }))
    await screen.findByText('Rock Night')
    expect(screen.getByText('₹500', { selector: 'strong' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'More tickets' }))
    expect(screen.getByRole('status')).toHaveTextContent('2')
    expect(screen.getByText('₹1,000', { selector: 'strong' })).toBeInTheDocument()
  })
  it('will not let the quantity exceed the seats left', async () => {
    show(ev({ availableSeats: 2 }))
    await screen.findByText('Rock Night')
    const more = screen.getByRole('button', { name: 'More tickets' })
    await userEvent.click(more)
    expect(more).toBeDisabled()
  })
  it('disables booking for a sold-out event', async () => {
    show(ev({ availableSeats: 0 }))
    expect(await screen.findByRole('button', { name: /book tickets/i })).toBeDisabled()
    expect(screen.getAllByText(/sold out/i).length).toBeGreaterThan(0)
  })
  it('disables booking for an event that has already started', async () => {
    show(ev({ dateTime: new Date(Date.now() - 3600e3).toISOString() }))
    expect(await screen.findByRole('button', { name: /book tickets/i })).toBeDisabled()
    expect(screen.getByText(/already started/i)).toBeInTheDocument()
  })
  it('books the chosen quantity and goes to the confirmation page', async () => {
    show(ev())
    vi.mocked(api.book).mockResolvedValue({ data: booking() })
    await userEvent.click(await screen.findByRole('button', { name: 'More tickets' }))
    await userEvent.click(screen.getByRole('button', { name: /book tickets/i }))
    await waitFor(() => expect(api.book).toHaveBeenCalledWith('e1', 2))
    expect(await screen.findByText('elsewhere')).toBeInTheDocument()
  })
  it('shows the server message when booking fails', async () => {
    show(ev())
    vi.mocked(api.book).mockRejectedValue(new ApiError(409, 'Only 1 tickets are left'))
    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 tickets are left')
  })
  it('asks anonymous visitors to log in instead of booking', async () => {
    localStorage.clear()
    show(ev())
    expect(await screen.findByRole('link', { name: /log in to book/i })).toBeInTheDocument()
  })
  it('shows an error state when the event cannot be loaded', async () => {
    vi.mocked(api.event).mockRejectedValue(new ApiError(500, 'Server down'))
    renderAt(<EventDetail />, '/events/e1', '/events/:id/:slug?')
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down')
  })
})
