import { z } from 'zod';

export const productResponseSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
    priceCents: z.int(),
    quantity: z.int(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: 'Product' });

export const productPageSchema = z
  .object({
    items: z.array(productResponseSchema),
    total: z.int().describe('Products matching the query, across all pages.'),
  })
  .meta({ id: 'ProductPage' });

export type ProductResponse = z.infer<typeof productResponseSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;
