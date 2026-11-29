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
    .setTitle('Products API')
    .setDescription(
      'CRUD for the product catalog. Unauthenticated by design: this is an assignment, see the README.',
    )
    .setVersion('1.0.0')
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(config.get('PORT', { infer: true }));
}

await bootstrap();
