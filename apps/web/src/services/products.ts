import { z } from 'zod';
import { env } from '@/env';
import { errorResponseSchema } from '@/lib/error-response';
import type { Result } from '@/lib/result';

const productSchema = z.object({
	id: z.string(),
	name: z.string().catch('Unnamed product'),
	description: z.string().nullable().catch(null),
	priceCents: z.number().catch(0),
	quantity: z.number().catch(0),
	createdAt: z.coerce.date().catch(new Date(0)),
});

const productPageSchema = z.object({
	items: z.array(productSchema).catch([]),
	total: z.number().catch(0),
});

export type Product = z.infer<typeof productSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;

export interface NewProduct {
	name: string;
	description?: string;
	priceCents: number;
	quantity: number;
}

export const fetchProducts = async ({
	limit,
	offset,
}: {
	limit: number;
	offset: number;
}): Promise<Result<ProductPage>> => {
	const url = new URL('/products', env.NEXT_PUBLIC_PRODUCTS_API_URL);
	url.searchParams.set('limit', String(limit));
	url.searchParams.set('offset', String(offset));

	const response = await fetch(url, { cache: 'no-store' });

	const body: unknown = await response.json();

	if (!response.ok) return { error: errorResponseSchema.parse(body) };

	return { data: productPageSchema.parse(body) };
};

export const createProduct = async (
	product: NewProduct,
): Promise<Result<null>> => {
	const response = await fetch(`${env.NEXT_PUBLIC_PRODUCTS_API_URL}/products`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(product),
	});

	if (!response.ok) {
		return { error: errorResponseSchema.parse(await response.json()) };
	}

	return { data: null };
};
