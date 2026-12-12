import { describe, it, expect } from 'vitest'
import { app, request, useCleanDb } from './helpers'
useCleanDb()

const register = async (email = 'asha@example.com') => {
  const r = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Asha Patel', email, password: 'password123' })
  return { h: { Authorization: `Bearer ${r.body.data.token}` } }
}
const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password })

describe('profile update', () => {
  const update = (h: any, body: object) => request(app).patch('/api/auth/me').set(h).send(body)

  it('requires login', async () => {
    expect((await request(app).patch('/api/auth/me').send({ name: 'New Name' })).status).toBe(401)
  })
  it('changes the name without asking for the password', async () => {
    const u = await register()
    const r = await update(u.h, { name: 'Asha Shah', email: 'asha@example.com' })
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ name: 'Asha Shah', email: 'asha@example.com' })
    expect(r.body.data.password_hash).toBeUndefined()
  })
  it('needs the current password to change the email', async () => {
    const u = await register()
    const body = { name: 'Asha Patel', email: 'new@example.com' }
    expect((await update(u.h, body)).status).toBe(400)
    expect((await update(u.h, { ...body, currentPassword: 'wrong-password' })).status).toBe(400)
    expect((await update(u.h, { ...body, currentPassword: 'password123' })).status).toBe(200)
    expect((await login('new@example.com', 'password123')).status).toBe(200)
  })
  it('rejects an email that another account uses', async () => {
    await register('taken@example.com')
    const u = await register()
    const r = await update(u.h, {
      name: 'Asha Patel',
      email: 'TAKEN@example.com',
      currentPassword: 'password123',
    })
    expect(r.status).toBe(409)
  })
  it('never changes the role', async () => {
    const u = await register()
    const r = await update(u.h, { name: 'Asha Patel', email: 'asha@example.com', role: 'ADMIN' })
    expect(r.body.data.role).toBe('USER')
  })
})

describe('password change', () => {
  const change = (h: any, body: object) =>
    request(app).put('/api/auth/me/password').set(h).send(body)

  it('requires login', async () => {
    expect((await request(app).put('/api/auth/me/password').send({})).status).toBe(401)
  })
  it('replaces the password', async () => {
    const u = await register()
    const r = await change(u.h, { currentPassword: 'password123', newPassword: 'brand-new-pass' })
    expect(r.status).toBe(204)
    expect((await login('asha@example.com', 'password123')).status).toBe(401)
    expect((await login('asha@example.com', 'brand-new-pass')).status).toBe(200)
  })
  it('rejects a wrong current password or a short new one', async () => {
    const u = await register()
    const wrong = await change(u.h, { currentPassword: 'nope', newPassword: 'brand-new-pass' })
    expect(wrong.status).toBe(400)
    const short = await change(u.h, { currentPassword: 'password123', newPassword: 'short' })
    expect(short.status).toBe(400)
    expect((await login('asha@example.com', 'password123')).status).toBe(200)
  })
})
