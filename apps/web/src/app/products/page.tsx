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
import { CreateProductForm } from './_components/create-product-form';
import { ProductsTable } from './_components/products-table';

export const metadata: Metadata = {
	title: 'Products',
	description: 'Add and view products.',
};

const ProductsPage = async ({ searchParams }: PageProps<'/products'>) => {
	const page = pageParamSchema.parse((await searchParams).page);

	return (
		<div className='grid items-start gap-6 lg:grid-cols-[22rem_1fr]'>
			<Card>
				<CardHeader>
					<CardTitle>Add product</CardTitle>
					<CardDescription>
						Stock is informational; orders don’t change it.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<CreateProductForm />
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Products</CardTitle>
					<CardDescription>Newest first.</CardDescription>
				</CardHeader>
				<CardContent>
					<Suspense key={page} fallback={<Skeleton className='h-40 w-full' />}>
						<ProductsTable page={page} />
					</Suspense>
				</CardContent>
			</Card>
		</div>
	);
};

export default ProductsPage;
