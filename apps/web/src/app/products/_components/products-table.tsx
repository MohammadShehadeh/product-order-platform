import { CircleAlertIcon, PackageIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { PAGE_SIZE, TablePager } from '@/components/table-pager';
import { errorMessage } from '@/lib/error-copy';
import { formatCents, formatDateTime } from '@/lib/format';
import { fetchProducts } from '@/services/products';

const NUMERIC_CELL = 'text-end tabular-nums';

export const ProductsTable = async ({ page }: { page: number }) => {
	const result = await fetchProducts({
		limit: PAGE_SIZE,
		offset: (page - 1) * PAGE_SIZE,
	});

	if (result.error) {
		return (
			<Alert variant='destructive'>
				<CircleAlertIcon />
				<AlertTitle>Products unavailable</AlertTitle>
				<AlertDescription>{errorMessage(result.error.code)}</AlertDescription>
			</Alert>
		);
	}

	if (result.data.total === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<PackageIcon />
					</EmptyMedia>
					<EmptyTitle>No products yet</EmptyTitle>
					<EmptyDescription>
						Add your first product with the form.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead className='text-end'>Price</TableHead>
						<TableHead className='text-end'>Stock</TableHead>
						<TableHead>Added</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{result.data.items.map((product) => (
						<TableRow key={product.id}>
							<TableCell className='max-w-80 whitespace-normal'>
								<p className='font-medium'>{product.name}</p>
								{product.description && (
									<p className='text-muted-foreground'>{product.description}</p>
								)}
							</TableCell>
							<TableCell className={NUMERIC_CELL}>
								{formatCents(product.priceCents)}
							</TableCell>
							<TableCell className={NUMERIC_CELL}>{product.quantity}</TableCell>
							<TableCell className='text-muted-foreground'>
								{formatDateTime(product.createdAt)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<TablePager pathname='/products' page={page} total={result.data.total} />
		</>
	);
};
