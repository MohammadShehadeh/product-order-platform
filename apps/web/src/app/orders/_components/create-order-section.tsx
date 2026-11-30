import { CircleAlertIcon, PackageIcon } from 'lucide-react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { CreateOrderForm } from './create-order-form';
import { errorMessage } from '@/lib/error-copy';
import { fetchProducts } from '@/services/products';

const PICKER_LIMIT = 100;

export const CreateOrderSection = async () => {
	const result = await fetchProducts({ limit: PICKER_LIMIT, offset: 0 });

	if (result.error) {
		return (
			<Alert variant='destructive'>
				<CircleAlertIcon />
				<AlertTitle>Products unavailable</AlertTitle>
				<AlertDescription>{errorMessage(result.error.code)}</AlertDescription>
			</Alert>
		);
	}

	if (result.data.items.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<PackageIcon />
					</EmptyMedia>
					<EmptyTitle>No products to order</EmptyTitle>
					<EmptyDescription>
						Orders reference products, so add one first.
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Button nativeButton={false} render={<Link href='/products' />}>
						Add a product
					</Button>
				</EmptyContent>
			</Empty>
		);
	}

	return <CreateOrderForm products={result.data.items} />;
};
