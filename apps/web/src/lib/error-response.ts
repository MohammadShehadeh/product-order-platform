import { z } from 'zod';

// The error body both services return.
export const errorResponseSchema = z.object({
	code: z.string(),
	message: z.string(),
});
