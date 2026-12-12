import pg from 'pg'
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
/** Runs `fn` inside a transaction: commits on success, rolls everything back on any error. */
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const r = await fn(c)
    await c.query('COMMIT')
    return r
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}
