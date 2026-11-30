import { z } from 'zod';
import { env } from '@/env';
import { errorResponseSchema } from '@/lib/error-response';
import type { Result } from '@/lib/result';

const orderItemSchema = z.object({
	id: z.string(),
	quantity: z.number().catch(0),
	unitPriceCents: z.number().catch(0),
	lineTotalCents: z.number().catch(0),
	product: z.object({ name: z.string() }).nullable().catch(null),
});

const orderSchema = z.object({
	id: z.string(),
	status: z.enum(['pending', 'completed', 'cancelled']).catch('pending'),
	totalCents: z.number().catch(0),
	items: z.array(orderItemSchema).catch([]),
	createdAt: z.coerce.date().catch(new Date(0)),
});

const orderListSchema = z.array(orderSchema).catch([]);

export type Order = z.infer<typeof orderSchema>;
export type OrderStatus = Order['status'];

export interface NewOrderItem {
	productId: string;
	quantity: number;
}

export const fetchOrders = async (): Promise<Result<Order[]>> => {
	const response = await fetch(`${env.NEXT_PUBLIC_ORDERS_API_URL}/orders`, {
		cache: 'no-store',
	});

	const body: unknown = await response.json();

	if (!response.ok) return { error: errorResponseSchema.parse(body) };

	return { data: orderListSchema.parse(body) };
};

export const createOrder = async (
	items: NewOrderItem[],
): Promise<Result<null>> => {
	const response = await fetch(`${env.NEXT_PUBLIC_ORDERS_API_URL}/orders`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ items }),
	});

	if (!response.ok) {
		const body: unknown = await response.json();
		return { error: errorResponseSchema.parse(body) };
	}

	return { data: null };
};
