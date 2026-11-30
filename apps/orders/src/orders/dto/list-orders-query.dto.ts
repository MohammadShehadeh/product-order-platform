import { z } from 'zod';

const MAX_PAGE_SIZE = 100;

export const listOrdersQuerySchema = z.strictObject({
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
    .describe('Number of orders to skip.'),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
