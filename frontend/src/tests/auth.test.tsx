import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { Login, Register } from '../pages/Auth'
import { renderAt } from './utils'
import { api, ApiError } from '../services/api'
vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { login: vi.fn(), register: vi.fn() },
}))
describe('Registration form', () => {
  it('shows validation messages and does not call the API for invalid input', async () => {
    renderAt(<Register />, '/register', '/register')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText('Enter your full name')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument()
    expect(api.register).not.toHaveBeenCalled()
  })
  it('submits valid details and signs the user in', async () => {
    vi.mocked(api.register).mockResolvedValue({
      data: { token: 'tok', user: { id: '1', name: 'Asha', email: 'a@b.co', role: 'USER' } },
    })
    renderAt(<Register />, '/register', '/register')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Full name'), 'Asha Patel')
    await u.type(screen.getByLabelText('Email'), 'asha@example.com')
    await u.type(screen.getByLabelText('Password'), 'password123')
    await u.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() =>
      expect(api.register).toHaveBeenCalledWith({
        name: 'Asha Patel',
        email: 'asha@example.com',
        password: 'password123',
      }),
    )
    expect(await screen.findByText('elsewhere')).toBeInTheDocument()
  })
})
describe('Login form', () => {
  it('requires an email and a password', async () => {
    renderAt(<Login />, '/login', '/login')
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
  })
  it('shows the server error for wrong credentials', async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError(401, 'Incorrect email or password'))
    renderAt(<Login />, '/login', '/login')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Email'), 'a@b.co')
    await u.type(screen.getByLabelText('Password'), 'wrongpass')
    await u.click(screen.getByRole('button', { name: /log in/i }))
    expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
  })
  it('shows and hides the password', async () => {
    renderAt(<Login />, '/login', '/login')
    const pw = screen.getByLabelText('Password')
    expect(pw).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(pw).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(pw).toHaveAttribute('type', 'password')
  })
  it('signs in with valid details and leaves the login page', async () => {
    vi.mocked(api.login).mockResolvedValue({
      data: { token: 't', user: { id: '1', name: 'A', email: 'a@b.co', role: 'USER' } },
    })
    renderAt(<Login />, '/login', '/login')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Email'), 'a@b.co')
    await u.type(screen.getByLabelText('Password'), 'password123')
    await u.click(screen.getByRole('button', { name: /log in/i }))
    await waitFor(() =>
      expect(api.login).toHaveBeenCalledWith({ email: 'a@b.co', password: 'password123' }),
    )
    expect(await screen.findByText('elsewhere')).toBeInTheDocument()
  })
})
describe('Registration password hint', () => {
  it('confirms once the password is long enough', async () => {
    renderAt(<Register />, '/register', '/register')
    const hint = screen.getByText('At least 8 characters')
    expect(hint).toHaveClass('text-ink-2')
    await userEvent.type(screen.getByLabelText('Password'), 'longenough1')
    expect(hint).toHaveClass('text-pine')
  })
})
