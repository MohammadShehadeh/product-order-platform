import { z } from 'zod';

export const updateOrderSchema = z
  .strictObject({
    status: z.enum(['completed', 'cancelled']),
  })
  .meta({ id: 'UpdateOrder' });

export type UpdateOrderDto = z.infer<typeof updateOrderSchema>;
