import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../context/auth'
import { AuthLayout } from '../pages/Auth'
import { Layout } from '../components/Layout'
import NotFound from '../pages/NotFound'

function setup(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="login" element={<AuthLayout />} />
          <Route path="register" element={<AuthLayout />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('login <-> register transition', () => {
  it('keeps the same blue panel mounted and swaps its side', async () => {
    const { container } = setup('/login')
    const panel = container.querySelector('aside') as HTMLElement
    expect(panel.className).toContain('lg:translate-x-full') // login: blue panel on the right

    await userEvent.click(screen.getByRole('link', { name: 'Create an account' }))
    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeInTheDocument()

    expect(container.querySelector('aside')).toBe(panel) // same DOM node => it can animate
    expect(panel.className).toContain('lg:translate-x-0') // register: blue panel on the left
  })

  it('slides back when switching to login', async () => {
    const { container } = setup('/register')
    const panel = container.querySelector('aside') as HTMLElement
    await userEvent.click(screen.getByRole('link', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(container.querySelector('aside')).toBe(panel)
    expect(panel.className).toContain('lg:translate-x-full')
  })

  it('survives inside the real app Layout (which animates page changes by path)', async () => {
    const { container } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="login" element={<AuthLayout />} />
              <Route path="register" element={<AuthLayout />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
    const panel = container.querySelector('aside') as HTMLElement
    await userEvent.click(screen.getByRole('link', { name: 'Create an account' }))
    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
    expect(container.querySelector('aside')).toBe(panel)
  })
})

describe('page not found', () => {
  it('shows a not-found page with a way back', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/nope']}>
          <Routes>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events')
  })
})
