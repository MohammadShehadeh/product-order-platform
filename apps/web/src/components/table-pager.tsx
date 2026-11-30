import Link from 'next/link';
import { z } from 'zod';
import { Button } from '@/components/ui/button';

export const PAGE_SIZE = 20;

export const pageParamSchema = z.coerce.number().int().min(1).catch(1);

const PagerLink = ({
	pathname,
	page,
	disabled,
	children,
}: {
	pathname: string;
	page: number;
	disabled: boolean;
	children: string;
}) => {
	if (disabled) {
		return (
			<Button variant='outline' size='sm' disabled>
				{children}
			</Button>
		);
	}

	return (
		<Button
			variant='outline'
			size='sm'
			nativeButton={false}
			render={<Link href={{ pathname, query: { page } }} />}
		>
			{children}
		</Button>
	);
};

export const TablePager = ({
	pathname,
	page,
	total,
}: {
	pathname: string;
	page: number;
	total: number;
}) => {
	if (total <= PAGE_SIZE) return null;

	const pageCount = Math.ceil(total / PAGE_SIZE);

	return (
		<nav
			aria-label='Pagination'
			className='flex items-center justify-between gap-4 pt-4'
		>
			<p className='text-muted-foreground text-xs'>
				Page {page} of {pageCount} · {total} total
			</p>
			<div className='flex gap-2'>
				<PagerLink pathname={pathname} page={page - 1} disabled={page <= 1}>
					Previous
				</PagerLink>
				<PagerLink
					pathname={pathname}
					page={page + 1}
					disabled={page >= pageCount}
				>
					Next
				</PagerLink>
			</div>
		</nav>
	);
};
