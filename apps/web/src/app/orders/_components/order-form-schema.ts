import { z } from 'zod';

export const orderFormSchema = z.object({
	productId: z.string().min(1, 'Choose a product'),
	quantity: z
		.int({ error: 'Enter a whole number' })
		.min(1, 'At least 1')
		.max(1000, 'At most 1000'),
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;
