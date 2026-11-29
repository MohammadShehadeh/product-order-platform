import { z } from 'zod';

const orderItemInputSchema = z.strictObject({
  productId: z.uuid(),
  quantity: z.int().positive().max(1000),
});

export const createOrderSchema = z
  .strictObject({
    items: z
      .array(orderItemInputSchema)
      .min(1)
      .max(50)
      .refine(
        (items) =>
          new Set(items.map((item) => item.productId)).size === items.length,
        { message: 'Each product may appear once; raise its quantity instead' },
      ),
  })
  .meta({ id: 'CreateOrder' });

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
