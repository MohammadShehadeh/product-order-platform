import { z } from 'zod';
import { orderStatuses } from '../../database/schema.js';
import { productSummarySchema } from '../products.client.js';

const orderItemResponseSchema = z
  .object({
    id: z.uuid(),
    productId: z.uuid(),
    quantity: z.int(),
    unitPriceCents: z
      .int()
      .describe('Unit price when the order was placed, in cents.'),
    lineTotalCents: z.int(),
    product: productSummarySchema
      .nullable()
      .describe(
        'Current product details from the products service; null if the product has since been deleted.',
      ),
  })
  .meta({ id: 'OrderItem' });

export const orderResponseSchema = z
  .object({
    id: z.uuid(),
    status: z.enum(orderStatuses),
    totalCents: z.int(),
    items: z.array(orderItemResponseSchema),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: 'Order' });

export const orderPageSchema = z
  .object({
    items: z.array(orderResponseSchema),
    total: z.int().describe('All orders, across all pages.'),
  })
  .meta({ id: 'OrderPage' });

export type OrderResponse = z.infer<typeof orderResponseSchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;
export type OrderItemResponse = z.infer<typeof orderItemResponseSchema>;
