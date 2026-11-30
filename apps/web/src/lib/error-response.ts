import { z } from 'zod';
import type { AppError } from '@/lib/result';

// A crashed or unreachable service answers with a plain-text or HTML page, not
// our JSON error, so anything unparseable counts as the service being down.
const errorResponseSchema = z
	.object({ code: z.string(), message: z.string() })
	.catch({
		code: 'NETWORK',
		message: 'The service returned an unreadable error',
	});

export const readErrorResponse = async (
	response: Response,
): Promise<AppError> =>
	errorResponseSchema.parse(await response.json().catch(() => null));
