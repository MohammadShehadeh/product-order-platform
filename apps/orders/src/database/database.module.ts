import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Env } from '../env';
import * as schema from './schema';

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

        // A local SQLite file needs its folder; a remote libSQL URL (Turso) doesn't.
        if (url.startsWith('file:')) {
          mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
        }

        const db: Database = drizzle({
          connection: { url, authToken },
          schema,
        });

        await migrate(db, {
          migrationsFolder: join(__dirname, '../../drizzle'),
        });

        return { db };
      },
    }),
  ],
})
export class DatabaseModule {}
