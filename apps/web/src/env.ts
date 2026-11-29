import { z } from 'zod';

const envSchema = z.object({
	NEXT_PUBLIC_PRODUCTS_API_URL: z.url().default('http://localhost:3001'),
	NEXT_PUBLIC_ORDERS_API_URL: z.url().default('http://localhost:3002'),
});

// Next only inlines NEXT_PUBLIC_ variables referenced by their full name.
export const env = envSchema.parse({
	NEXT_PUBLIC_PRODUCTS_API_URL: process.env.NEXT_PUBLIC_PRODUCTS_API_URL,
	NEXT_PUBLIC_ORDERS_API_URL: process.env.NEXT_PUBLIC_ORDERS_API_URL,
});
