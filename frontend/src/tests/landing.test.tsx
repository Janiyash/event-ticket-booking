import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Home from '../pages/Home'
import { Layout } from '../components/Layout'
import { Faq } from '../components/Faq'
import { TaglineReveal } from '../components/TaglineReveal'
import { ev, login, renderAt } from './utils'
import { api } from '../services/api'
import { AuthProvider } from '../context/auth'

vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { events: vi.fn() },
}))

describe('Home page', () => {
  beforeEach(() => login({ id: 'u1', name: 'Asha', email: 'a@b.co', role: 'USER' }))
  it('has one primary action, the tagline, proof from real data and the FAQ', async () => {
    vi.mocked(api.events).mockResolvedValue({
      data: [ev({ name: 'Jazz Evening', availableSeats: 40 }), ev({ id: 'e2', name: 'Derby Day', availableSeats: 10 })],
      meta: { page: 1, pageSize: 8, total: 2 },
    })
    renderAt(<Home />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Book live events')
    expect(screen.getAllByRole('link', { name: /Browse upcoming events/ }).length).toBe(2) // top and final, same label
    expect(screen.getByRole('region', { name: 'Our promise' })).toHaveTextContent(/Every seat count you see is the real number/)
    expect(await screen.findAllByText('Jazz Evening')).not.toHaveLength(0)
    expect(screen.getByText('events on sale right now')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Can I cancel a booking?' })).toBeInTheDocument()
  })
  it('shows a card shaped skeleton while loading and an error with retry on failure', async () => {
    vi.mocked(api.events).mockRejectedValue(new Error('Boom'))
    renderAt(<Home />)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Boom')
  })
})

describe('FAQ', () => {
  it('opens one answer at a time', async () => {
    render(<Faq items={[{ q: 'First?', a: 'Answer one.' }, { q: 'Second?', a: 'Answer two.' }]} />)
    expect(screen.getByRole('button', { name: 'First?' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Second?' }))
    expect(screen.getByRole('button', { name: 'Second?' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'First?' })).toHaveAttribute('aria-expanded', 'false')
    expect(await screen.findByText('Answer two.')).toBeInTheDocument()
  })
})

describe('Tagline reveal', () => {
  it('renders every word, fully visible when the browser cannot observe scrolling', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    render(<TaglineReveal text="Book in one step" />)
    const words = ['Book', 'in', 'one', 'step']
    for (const w of words) expect(screen.getByText(new RegExp(`^${w}`))).toHaveClass('opacity-100')
  })
})

describe('Navigation', () => {
  const setup = () =>
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="events" element={<p>events page</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
  it('opens a full height menu on phones and closes it with Escape', async () => {
    setup()
    const toggle = screen.getByRole('button', { name: 'Open menu' })
    await userEvent.click(toggle)
    expect(await screen.findByRole('dialog', { name: 'Menu' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument())
  })
  it('marks the current page and links to the legal pages', () => {
    setup()
    expect(screen.getAllByRole('link', { name: 'Events' })[0]).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Terms of service' })).toHaveAttribute('href', '/terms')
  })
})
