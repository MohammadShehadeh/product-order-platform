import {
  BadRequestException,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';

export const errorResponseSchema = z
  .object({
    statusCode: z.int(),
    code: z
      .string()
      .describe('Stable, machine-readable reason, e.g. PRODUCT_NOT_FOUND.'),
    message: z.string().describe('Developer-facing detail; not end-user copy.'),
  })
  .meta({ id: 'ErrorResponse' });

type ErrorResponse = z.infer<typeof errorResponseSchema>;

const thrownErrorSchema = z.object({ code: z.string(), message: z.string() });

interface ValidationIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[];
}

export function validationException(
  issues: readonly ValidationIssue[],
): BadRequestException {
  const messages = issues.map((issue) => {
    const path = (issue.path ?? [])
      .map((segment) =>
        String(typeof segment === 'object' ? segment.key : segment),
      )
      .join('.');

    return path ? `${path}: ${issue.message}` : issue.message;
  });

  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: messages.join('; '),
  });
}

@Catch()
export class ErrorResponseFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorResponseFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        'Unhandled error',
        exception instanceof Error ? exception.stack : String(exception),
      );

      const body: ErrorResponse = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      };

      response.status(body.statusCode).json(body);
      return;
    }

    const statusCode = exception.getStatus();
    const thrown = thrownErrorSchema.safeParse(exception.getResponse());

    // Framework errors (unknown route, malformed JSON) carry no code; the status
    // name stands in.
    const body: ErrorResponse = thrown.success
      ? { statusCode, ...thrown.data }
      : {
          statusCode,
          code: HttpStatus[statusCode] ?? 'HTTP_ERROR',
          message: exception.message,
        };

    response.status(statusCode).json(body);
  }
}
