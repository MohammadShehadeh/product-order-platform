import { CircleAlertIcon, ReceiptTextIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { fetchOrders, type OrderStatus } from '@/services/orders';
import { errorMessage } from '@/lib/error-copy';
import { formatCents, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS_BADGE = {
	pending: 'secondary',
	completed: 'default',
	cancelled: 'outline',
} as const satisfies Record<OrderStatus, string>;

export const OrdersTable = async ({ page }: { page: number }) => {
	const result = await fetchOrders({
		limit: PAGE_SIZE,
		offset: (page - 1) * PAGE_SIZE,
	});

	if (result.error) {
		return (
			<Alert variant='destructive'>
				<CircleAlertIcon />
				<AlertTitle>Orders unavailable</AlertTitle>
				<AlertDescription>{errorMessage(result.error.code)}</AlertDescription>
			</Alert>
		);
	}

	if (result.data.total === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<ReceiptTextIcon />
					</EmptyMedia>
					<EmptyTitle>No orders yet</EmptyTitle>
					<EmptyDescription>
						Place your first order with the form.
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
						<TableHead>Placed</TableHead>
						<TableHead>Items</TableHead>
						<TableHead>Status</TableHead>
						<TableHead className='text-end'>Total</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{result.data.items.map((order) => (
						<TableRow key={order.id} className='align-top'>
							<TableCell className='text-muted-foreground'>
								{formatDateTime(order.createdAt)}
							</TableCell>
							<TableCell className='min-w-64'>
								<ul className='flex flex-col gap-1'>
									{order.items.map((item) => (
										<li key={item.id} className='flex justify-between gap-4'>
											<span
												className={cn(
													!item.product && 'text-muted-foreground italic',
												)}
											>
												{item.quantity} ×{' '}
												{item.product?.name ?? 'Deleted product'}
											</span>
											<span className='text-muted-foreground tabular-nums'>
												{formatCents(item.unitPriceCents)} each
											</span>
										</li>
									))}
								</ul>
							</TableCell>
							<TableCell>
								<Badge variant={STATUS_BADGE[order.status]}>
									{order.status}
								</Badge>
							</TableCell>
							<TableCell className='text-end font-medium tabular-nums'>
								{formatCents(order.totalCents)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<TablePager pathname='/orders' page={page} total={result.data.total} />
		</>
	);
};
