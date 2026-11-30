import { z } from 'zod';

export const productFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, 'Enter a name')
		.max(200, 'Keep it under 200 characters'),
	description: z.string().trim().max(2000, 'Keep it under 2000 characters'),
	price: z
		.number({ error: 'Enter a price' })
		.min(0, 'Price can’t be negative')
		.max(1_000_000, 'Price is too high'),
	quantity: z
		.int({ error: 'Enter a whole number' })
		.min(0, 'Stock can’t be negative'),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
