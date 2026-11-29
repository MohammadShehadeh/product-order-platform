import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { configureApp } from './configure-app.js';
import { AppModule } from './app.module.js';
import type { Env } from './env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.enableCors({ origin: config.get('CORS_ORIGIN', { infer: true }) });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Orders API')
    .setDescription(
      'CRUD for orders. Each item references a product by ID; product details come from the products service. Unauthenticated by design: this is an assignment, see the README.',
    )
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(config.get('PORT', { infer: true }));
}

await bootstrap();
