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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/error-copy';
import { errorCodeOf, QueryError } from '@/lib/query-error';
import { createProduct } from '@/services/products';
import {
	productFormSchema,
	type ProductFormValues,
} from './product-form-schema';

export const CreateProductForm = () => {
	const form = useForm<ProductFormValues>({
		defaultValues: { name: '', description: '', price: 0, quantity: 0 },
		mode: 'onTouched',
		resolver: zodResolver(productFormSchema),
	});

	const router = useRouter();
	const mutation = useMutation({
		mutationFn: async ({
			price,
			description,
			...product
		}: ProductFormValues) => {
			const result = await createProduct({
				...product,
				description: description || undefined,
				priceCents: Math.round(price * 100),
			});

			if (result.error) throw new QueryError(result.error.code);
		},
		onSuccess: (_data, { name }) => {
			toast.success(`${name} added`);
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
				<Field data-invalid={!!errors.name}>
					<FieldLabel htmlFor='name'>Name</FieldLabel>
					<Input
						id='name'
						aria-invalid={!!errors.name}
						{...form.register('name')}
					/>
					<FieldError errors={[errors.name]} />
				</Field>
				<Field data-invalid={!!errors.description}>
					<FieldLabel htmlFor='description'>Description (optional)</FieldLabel>
					<Textarea
						id='description'
						aria-invalid={!!errors.description}
						{...form.register('description')}
					/>
					<FieldError errors={[errors.description]} />
				</Field>
				<div className='grid grid-cols-2 gap-4'>
					<Field data-invalid={!!errors.price}>
						<FieldLabel htmlFor='price'>Price (USD)</FieldLabel>
						<Input
							id='price'
							type='number'
							inputMode='decimal'
							min={0}
							step={0.01}
							aria-invalid={!!errors.price}
							{...form.register('price', { valueAsNumber: true })}
						/>
						<FieldError errors={[errors.price]} />
					</Field>
					<Field data-invalid={!!errors.quantity}>
						<FieldLabel htmlFor='quantity'>Stock</FieldLabel>
						<Input
							id='quantity'
							type='number'
							min={0}
							step={1}
							aria-invalid={!!errors.quantity}
							{...form.register('quantity', { valueAsNumber: true })}
						/>
						<FieldError errors={[errors.quantity]} />
					</Field>
				</div>
				<Button type='submit' disabled={mutation.isPending}>
					{mutation.isPending ? <Spinner /> : null}
					Add product
				</Button>
			</FieldGroup>
		</form>
	);
};
