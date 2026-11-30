import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql/web';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Env } from '../env.js';
import * as schema from './schema.js';

export type Database = LibSQLDatabase<typeof schema>;

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const url = config.get('ORDERS_DATABASE_URL', { infer: true });
        const authToken = config.get('ORDERS_DATABASE_AUTH_TOKEN', {
          infer: true,
        });

        if (url.startsWith('file:')) {
          mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
        }

        const db: Database = drizzle({
          // Turso goes over HTTP and needs no native module, which Vercel can't
          // ship. Only a local SQLite file loads the native client, on demand.
          client: url.startsWith('file:')
            ? (await import('@libsql/client/sqlite3')).createClient({ url })
            : createClient({ url, authToken }),
          schema,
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
