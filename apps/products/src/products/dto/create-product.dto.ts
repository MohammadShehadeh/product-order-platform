import { z } from 'zod';

export const createProductSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(200),
    description: z.string().trim().max(2000).optional(),
    priceCents: z
      .int()
      .nonnegative()
      .describe('Unit price in cents, e.g. 1999 for 19.99.'),
    quantity: z
      .int()
      .nonnegative()
      .describe(
        'Units in stock. Informational only: orders do not reserve or decrement it.',
      ),
  })
  .meta({ id: 'CreateProduct' });

export type CreateProductDto = z.infer<typeof createProductSchema>;
