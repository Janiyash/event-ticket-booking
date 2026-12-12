import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { Bookings } from '../pages/Bookings'
import { booking, ev, renderAt } from './utils'
import { api } from '../services/api'
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { myBookings: vi.fn(), cancel: vi.fn() },
}))
describe('My bookings', () => {
  it('lists bookings and offers Cancel only where it is allowed', async () => {
    vi.mocked(api.myBookings).mockResolvedValue({
      data: [
        booking({ id: 'a1111111', event: ev({ name: 'Future Show' }) }),
        booking({ id: 'b2222222', status: 'CANCELLED', event: ev({ name: 'Cancelled Show' }) }),
        booking({
          id: 'c3333333',
          event: ev({
            name: 'Started Show',
            dateTime: new Date(Date.now() - 3600e3).toISOString(),
          }),
        }),
      ],
    })
    renderAt(<Bookings />, '/bookings', '/bookings')
    await screen.findByText('Future Show')
    expect(screen.getAllByRole('button', { name: /cancel booking/i })).toHaveLength(1)
    expect(screen.getByText('Event has started')).toBeInTheDocument()
    expect(screen.getAllByText('Cancelled', { selector: 'span' }).length).toBeGreaterThan(0)
    expect(screen.getByText(/Booking ID a1111111/)).toBeInTheDocument()
  })
  it('cancels only after the in-page confirmation', async () => {
    vi.mocked(api.myBookings).mockResolvedValue({ data: [booking()] })
    vi.mocked(api.cancel).mockResolvedValue({ data: booking({ status: 'CANCELLED' }) })
    renderAt(<Bookings />, '/bookings', '/bookings')
    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }))
    expect(api.cancel).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel' }))
    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith('b1234567-aaaa'))
  })
  it('keeps the booking when the person backs out', async () => {
    vi.mocked(api.myBookings).mockResolvedValue({ data: [booking()] })
    renderAt(<Bookings />, '/bookings', '/bookings')
    await userEvent.click(await screen.findByRole('button', { name: /cancel booking/i }))
    await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }))
    expect(api.cancel).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument()
  })
  it('shows an empty state', async () => {
    vi.mocked(api.myBookings).mockResolvedValue({ data: [] })
    renderAt(<Bookings />, '/bookings', '/bookings')
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument()
  })
  it('shows an error state', async () => {
    vi.mocked(api.myBookings).mockRejectedValue(new Error('Network down'))
    renderAt(<Bookings />, '/bookings', '/bookings')
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
  })
  it('filters bookings with the tabs and shows spend for confirmed ones only', async () => {
    vi.mocked(api.myBookings).mockResolvedValue({
      data: [
        booking({ id: 'a1111111-x', event: ev({ name: 'Future Show' }) }),
        booking({ id: 'c3333333-x', status: 'CANCELLED', event: ev({ name: 'Dropped Show' }) }),
      ],
    })
    renderAt(<Bookings />, '/bookings', '/bookings')
    await screen.findByText('Future Show')
    expect(screen.getByText('₹1,000', { selector: 'dd' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Cancelled/ }))
    expect(screen.getByText('Dropped Show')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Future Show')).not.toBeInTheDocument())
  })
})
