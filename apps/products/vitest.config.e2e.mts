import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      PRODUCTS_DATABASE_URL: `file:${join(tmpdir(), `products-e2e-${Date.now()}.db`)}`,
    },
  },
});
