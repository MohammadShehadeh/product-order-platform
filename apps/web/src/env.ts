import { z } from 'zod';

// Server-only. On Vercel these are service bindings; locally they default to
// the services' dev ports. The browser never uses them: it calls `/api/...`.
const envSchema = z.object({
	PRODUCTS_SERVICE_URL: z.url().default('http://localhost:3001'),
	ORDERS_SERVICE_URL: z.url().default('http://localhost:3002'),
	VERCEL: z.unknown().optional(),
});

export const env = envSchema.parse({
	PRODUCTS_SERVICE_URL: process.env.PRODUCTS_SERVICE_URL,
	ORDERS_SERVICE_URL: process.env.ORDERS_SERVICE_URL,
	VERCEL: process.env.VERCEL,
});
