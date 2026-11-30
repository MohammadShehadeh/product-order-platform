import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import {
  ErrorResponseFilter,
  validationException,
} from './error-response.filter.js';

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({ exceptionFactory: validationException }),
  );
  app.useGlobalFilters(new ErrorResponseFilter());
  app.enableShutdownHooks();
}
