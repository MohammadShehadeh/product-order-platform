import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Env } from '../env';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const url = config.get('PRODUCTS_DATABASE_URL', { infer: true });
        const authToken = config.get('PRODUCTS_DATABASE_AUTH_TOKEN', {
          infer: true,
        });

        // A local SQLite file needs its folder; a remote libSQL URL (Turso) doesn't.
        if (url.startsWith('file:')) {
          mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
        }

        const db = drizzle({ connection: { url, authToken } });

        await migrate(db, {
          migrationsFolder: join(__dirname, '../../drizzle'),
        });

        return { db };
      },
    }),
  ],
})
export class DatabaseModule {}
