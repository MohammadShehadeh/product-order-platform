import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { pageParamSchema } from '@/components/table-pager';
import { CreateOrderSection } from './_components/create-order-section';
import { OrdersTable } from './_components/orders-table';

export const metadata: Metadata = {
	title: 'Orders',
	description: 'Place and view orders with their product details.',
};

const OrdersPage = async ({ searchParams }: PageProps<'/orders'>) => {
	const page = pageParamSchema.parse((await searchParams).page);

	return (
		<div className='grid items-start gap-6 lg:grid-cols-[26rem_1fr]'>
			<Card>
				<CardHeader>
					<CardTitle>Place order</CardTitle>
					<CardDescription>
						Prices are locked in when the order is placed.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Suspense fallback={<Skeleton className='h-24 w-full' />}>
						<CreateOrderSection />
					</Suspense>
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Orders</CardTitle>
					<CardDescription>
						Product details come live from the products service.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Suspense key={page} fallback={<Skeleton className='h-40 w-full' />}>
						<OrdersTable page={page} />
					</Suspense>
				</CardContent>
			</Card>
		</div>
	);
};

export default OrdersPage;
