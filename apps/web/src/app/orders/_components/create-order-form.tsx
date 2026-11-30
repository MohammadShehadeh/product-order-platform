'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
	NativeSelect,
	NativeSelectOption,
} from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { errorMessage } from '@/lib/error-copy';
import { formatCents } from '@/lib/format';
import { errorCodeOf, QueryError } from '@/lib/query-error';
import { createOrder } from '@/services/orders';
import type { Product } from '@/services/products';
import { orderFormSchema, type OrderFormValues } from './order-form-schema';

interface CreateOrderFormProps {
	products: Product[];
}

export const CreateOrderForm = ({ products }: CreateOrderFormProps) => {
	const form = useForm<OrderFormValues>({
		defaultValues: { productId: '', quantity: 1 },
		mode: 'onTouched',
		resolver: zodResolver(orderFormSchema),
	});

	const router = useRouter();
	const mutation = useMutation({
		mutationFn: async (item: OrderFormValues) => {
			const result = await createOrder([item]);

			if (result.error) throw new QueryError(result.error.code);
		},
		onSuccess: () => {
			toast.success('Order placed');
			form.reset();
			router.refresh();
		},
		onError: (error) => toast.error(errorMessage(errorCodeOf(error))),
	});

	const { errors } = form.formState;

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
		>
			<FieldGroup>
				<Field data-invalid={!!errors.productId}>
					<FieldLabel htmlFor='productId'>Product</FieldLabel>
					<NativeSelect
						id='productId'
						className='w-full'
						aria-invalid={!!errors.productId}
						{...form.register('productId')}
					>
						<NativeSelectOption value=''>Choose a product</NativeSelectOption>
						{products.map((product) => (
							<NativeSelectOption key={product.id} value={product.id}>
								{product.name} — {formatCents(product.priceCents)}
							</NativeSelectOption>
						))}
					</NativeSelect>
					<FieldError errors={[errors.productId]} />
				</Field>
				<Field data-invalid={!!errors.quantity}>
					<FieldLabel htmlFor='quantity'>Quantity</FieldLabel>
					<Input
						id='quantity'
						type='number'
						min={1}
						step={1}
						aria-invalid={!!errors.quantity}
						{...form.register('quantity', { valueAsNumber: true })}
					/>
					<FieldError errors={[errors.quantity]} />
				</Field>
				<Button type='submit' disabled={mutation.isPending}>
					{mutation.isPending ? <Spinner /> : null}
					Place order
				</Button>
			</FieldGroup>
		</form>
	);
};
