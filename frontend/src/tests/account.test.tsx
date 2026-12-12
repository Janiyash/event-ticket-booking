import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Account from '../pages/Account'
import { Layout } from '../components/Layout'
import { api } from '../services/api'
import { login, renderAt } from './utils'

vi.mock('../services/api', async (o) => ({
  ...(await o<typeof import('../services/api')>()),
  api: { updateProfile: vi.fn(), changePassword: vi.fn() },
}))

const user = { id: 'u1', name: 'Asha Patel', email: 'asha@example.com', role: 'USER' as const }
beforeEach(() => {
  vi.resetAllMocks()
  login(user)
})

describe('Profile menu', () => {
  it('shows initials and opens a menu with settings and log out', async () => {
    renderAt(<Layout />)
    const avatar = screen.getByRole('button', { name: 'Account menu' })
    expect(avatar).toHaveTextContent('AP')
    expect(screen.queryByRole('link', { name: 'Account settings' })).not.toBeInTheDocument()
    await userEvent.click(avatar)
    expect(screen.getByRole('link', { name: 'Account settings' })).toHaveAttribute('href', '/account')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('link', { name: 'Account settings' })).not.toBeInTheDocument()
  })
})

describe('Account settings', () => {
  it('saves a new name', async () => {
    vi.mocked(api.updateProfile).mockResolvedValue({ data: { ...user, name: 'Asha Shah' } })
    renderAt(<Account />)
    const name = screen.getByLabelText('Full name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Asha Shah')
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('Profile saved')).toBeInTheDocument()
    expect(api.updateProfile).toHaveBeenCalledWith({ name: 'Asha Shah', email: user.email })
  })
  it('asks for the current password when the email changes', async () => {
    renderAt(<Account />)
    expect(screen.queryByLabelText('Password to confirm the email change')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email'), 'x')
    expect(screen.getByLabelText('Password to confirm the email change')).toBeInTheDocument()
  })
  it('changes the password and checks the confirmation', async () => {
    vi.mocked(api.changePassword).mockResolvedValue(undefined)
    renderAt(<Account />)
    await userEvent.type(screen.getByLabelText('Current password'), 'password123')
    await userEvent.type(screen.getByLabelText('New password'), 'brand-new-pass')
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'different-pass')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(api.changePassword).not.toHaveBeenCalled()
    await userEvent.clear(screen.getByLabelText('Confirm new password'))
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'brand-new-pass')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Password changed')).toBeInTheDocument()
  })
})
