import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    fileParallelism: false,
    hookTimeout: 30000,
    testTimeout: 30000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/ebs_test',
      JWT_SECRET: 'test-secret-test-secret-test-secret',
      BCRYPT_COST: '4',
      NODE_ENV: 'test',
    },
  },
})
