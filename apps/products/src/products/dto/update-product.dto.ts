import { z } from 'zod';
import { createProductSchema } from './create-product.dto.js';

export const updateProductSchema = createProductSchema
  .partial()
  .refine((dto) => Object.keys(dto).length > 0, {
    message: 'Provide at least one field to update',
  })
  .meta({ id: 'UpdateProduct' });

export type UpdateProductDto = z.infer<typeof updateProductSchema>;
