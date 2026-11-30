import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3002),
  ORDERS_DATABASE_URL: z.string().min(1).default('file:data/orders.db'),
  ORDERS_DATABASE_AUTH_TOKEN: z.string().min(1).optional(),
  PRODUCTS_SERVICE_URL: z.url().default('http://localhost:3001'),
});

export type Env = z.infer<typeof envSchema>;
