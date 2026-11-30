import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  PRODUCTS_DATABASE_URL: z.string().min(1).default('file:data/products.db'),
  PRODUCTS_DATABASE_AUTH_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;
