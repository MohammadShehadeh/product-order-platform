import { z } from 'zod';

const MAX_IDS_PER_REQUEST = 100;

export const listProductsQuerySchema = z.strictObject({
  ids: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(z.uuid()).min(1).max(MAX_IDS_PER_REQUEST))
    .optional()
    .describe(`Comma-separated product IDs, max ${MAX_IDS_PER_REQUEST}.`),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
