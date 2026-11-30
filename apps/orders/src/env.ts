import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3002),
  DATABASE_FILE: z.string().min(1).default('data/orders.db'),
  PRODUCTS_SERVICE_URL: z.url().default('http://localhost:3001'),
});

export type Env = z.infer<typeof envSchema>;
