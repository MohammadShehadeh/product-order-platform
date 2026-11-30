import { z } from 'zod';

const MAX_IDS_PER_REQUEST = 100;
const MAX_PAGE_SIZE = 100;

export const listProductsQuerySchema = z.strictObject({
  ids: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(z.uuid()).min(1).max(MAX_IDS_PER_REQUEST))
    .optional()
    .describe(`Comma-separated product IDs, max ${MAX_IDS_PER_REQUEST}.`),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(20)
    .describe(`Page size, max ${MAX_PAGE_SIZE}.`),
  offset: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(0)
    .describe('Number of products to skip.'),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
