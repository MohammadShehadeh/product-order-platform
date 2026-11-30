import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql/web';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Env } from '../env.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const url = config.get('PRODUCTS_DATABASE_URL', { infer: true });
        const authToken = config.get('PRODUCTS_DATABASE_AUTH_TOKEN', {
          infer: true,
        });

        if (url.startsWith('file:')) {
          mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
        }

        const db = drizzle({
          // Turso goes over HTTP and needs no native module, which Vercel can't
          // ship. Only a local SQLite file loads the native client, on demand.
          client: url.startsWith('file:')
            ? (await import('@libsql/client/sqlite3')).createClient({ url })
            : createClient({ url, authToken }),
        });

        await migrate(db, {
          migrationsFolder: join(import.meta.dirname, '../drizzle'),
        });

        return { db };
      },
    }),
  ],
})
export class DatabaseModule {}
