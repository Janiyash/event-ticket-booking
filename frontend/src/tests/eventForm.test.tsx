import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { EventFormPage } from '../pages/Admin'
import { ev, login, renderAt } from './utils'
import { api, ApiError } from '../services/api'
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { createEvent: vi.fn(), updateEvent: vi.fn(), event: vi.fn() },
}))

const newForm = () => renderAt(<EventFormPage />, '/admin/events/new', '/admin/events/new')

/** Fills every required field with valid values. */
async function fillValid() {
  const u = userEvent.setup()
  await u.type(screen.getByLabelText('Event code'), 'JAZZ-1')
  await u.type(screen.getByLabelText('Event name'), 'Jazz Night')
  await u.type(screen.getByLabelText('Category'), 'Music')
  await u.type(screen.getByLabelText('Venue'), 'Blue Hall')
  fireEvent.change(screen.getByLabelText('Date and time'), {
    target: { value: '2030-05-01T19:30' },
  })
  await u.type(screen.getByLabelText('Ticket price (₹)'), '1500')
  await u.type(screen.getByLabelText('Seats available'), '80')
  return u
}

describe('Event form', () => {
  beforeEach(() => login({ id: 'a', name: 'Admin', email: 'a@x.co', role: 'ADMIN' }))

  it('shows validation messages and does not call the API for an empty form', async () => {
    newForm()
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))
    expect(await screen.findByText('Use at least 3 characters')).toBeInTheDocument()
    expect(screen.getByText('Enter an event name')).toBeInTheDocument()
    expect(screen.getByText('Enter a venue')).toBeInTheDocument()
    expect(screen.getByText('Choose a date and time')).toBeInTheDocument()
    expect(api.createEvent).not.toHaveBeenCalled()
  })

  it('creates an event with the right values and returns to the list', async () => {
    vi.mocked(api.createEvent).mockResolvedValue({ data: ev() })
    newForm()
    const u = await fillValid()
    await u.click(screen.getByRole('button', { name: 'Create event' }))
    await waitFor(() =>
      expect(api.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'JAZZ-1',
          name: 'Jazz Night',
          category: 'Music',
          venue: 'Blue Hall',
          ticketPrice: 1500,
          totalSeats: 80,
          dateTime: new Date('2030-05-01T19:30').toISOString(),
          description: null,
          imageUrl: null,
        }),
      ),
    )
    expect(await screen.findByText('elsewhere')).toBeInTheDocument()
  })

  it('updates the preview card while the admin types', async () => {
    newForm()
    expect(screen.getByText('Your event name')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Event name'), 'Jazz Night')
    expect(screen.getByText('Jazz Night')).toBeInTheDocument()
    expect(screen.queryByText('Your event name')).not.toBeInTheDocument()
  })

  it('shows a duplicate event code on the code field', async () => {
    vi.mocked(api.createEvent).mockRejectedValue(
      new ApiError(409, 'That event code is already in use', { eventCode: 'Code already exists' }),
    )
    newForm()
    const u = await fillValid()
    await u.click(screen.getByRole('button', { name: 'Create event' }))
    expect(await screen.findByText('Code already exists')).toBeInTheDocument()
    expect(screen.getByLabelText('Event code')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('That event code is already in use')).toBeInTheDocument()
  })

  it('edits an existing event with its values filled in', async () => {
    vi.mocked(api.event).mockResolvedValue({ data: ev() })
    vi.mocked(api.updateEvent).mockResolvedValue({ data: ev() })
    renderAt(<EventFormPage />, '/admin/events/e1/edit', '/admin/events/:id/edit')
    expect(await screen.findByDisplayValue('Rock Night')).toBeInTheDocument()
    expect(screen.getByLabelText('Total seats')).toHaveValue(100)
    const price = screen.getByLabelText('Ticket price (₹)')
    await userEvent.clear(price)
    await userEvent.type(price, '650')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(api.updateEvent).toHaveBeenCalledWith(
        'e1',
        expect.objectContaining({ ticketPrice: 650 }),
      ),
    )
  })
})
