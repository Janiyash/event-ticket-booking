import 'dotenv/config'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { pool } from './db'
export async function migrate() {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations')
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort())
    await pool.query(readFileSync(join(dir, f), 'utf8'))
}
if (process.argv[1]?.endsWith('migrate.ts')) {
  await migrate()
  console.log('Migrations applied')
  await pool.end()
}
