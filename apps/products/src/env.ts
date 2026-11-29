import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  DATABASE_FILE: z.string().min(1).default('data/products.db'),
});

export type Env = z.infer<typeof envSchema>;
