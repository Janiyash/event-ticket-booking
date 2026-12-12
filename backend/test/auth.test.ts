import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/ebs_test'
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret'
const { app } = await import('../src/app')
const { pool } = await import('../src/db')
const { migrate } = await import('../src/migrate')
const u = { name: 'Asha Patel', email: 'asha@example.com', password: 'password123' }
beforeAll(async () => {
  await migrate()
})
beforeEach(async () => {
  await pool.query('TRUNCATE users CASCADE')
})
afterAll(async () => {
  await pool.end()
})
describe('register', () => {
  it('creates a user and returns a token without the hash', async () => {
    const r = await request(app).post('/api/auth/register').send(u)
    expect(r.status).toBe(201)
    expect(r.body.data.token).toBeTruthy()
    expect(r.body.data.user).toMatchObject({ name: u.name, email: u.email, role: 'USER' })
    expect(JSON.stringify(r.body)).not.toMatch(/password/i)
  })
  it('stores a bcrypt hash, not the password', async () => {
    await request(app).post('/api/auth/register').send(u)
    const { rows } = await pool.query('SELECT password_hash FROM users')
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/)
    expect(rows[0].password_hash).not.toContain(u.password)
  })
  it('rejects a duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send(u)
    const r = await request(app)
      .post('/api/auth/register')
      .send({ ...u, email: 'ASHA@example.com' })
    expect(r.status).toBe(409)
    expect(r.body.error.message).toMatch(/already/i)
  })
  it('rejects invalid email, short password and missing fields with 400', async () => {
    for (const b of [{ ...u, email: 'nope' }, { ...u, password: 'short' }, { email: u.email }]) {
      const r = await request(app).post('/api/auth/register').send(b)
      expect(r.status).toBe(400)
    }
  })
  it('never lets a client self-assign admin', async () => {
    const r = await request(app)
      .post('/api/auth/register')
      .send({ ...u, role: 'ADMIN' })
    expect(r.body.data.user.role).toBe('USER')
  })
})
describe('login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(u)
  })
  it('logs in with correct credentials', async () => {
    const r = await request(app)
      .post('/api/auth/login')
      .send({ email: 'Asha@Example.com', password: u.password })
    expect(r.status).toBe(200)
    expect(r.body.data.token).toBeTruthy()
    expect(r.body.data.user.email).toBe(u.email)
  })
  it('gives the same 401 for wrong password and unknown email', async () => {
    const a = await request(app)
      .post('/api/auth/login')
      .send({ email: u.email, password: 'wrongpass1' })
    const b = await request(app)
      .post('/api/auth/login')
      .send({ email: 'who@example.com', password: 'wrongpass1' })
    expect(a.status).toBe(401)
    expect(b.status).toBe(401)
    expect(a.body.error.message).toBe(b.body.error.message)
  })
  it('rejects a missing body with 400', async () => {
    expect((await request(app).post('/api/auth/login').send({})).status).toBe(400)
  })
})
describe('auth middleware', () => {
  it('rejects missing and invalid tokens, accepts a valid one', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401)
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer bad')).status).toBe(
      401,
    )
    const { body } = await request(app).post('/api/auth/register').send(u)
    const r = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${body.data.token}`)
    expect(r.status).toBe(200)
    expect(r.body.data.email).toBe(u.email)
  })
})
