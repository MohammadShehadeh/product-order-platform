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
        const file = config.get('DATABASE_FILE', { infer: true });

        mkdirSync(dirname(file), { recursive: true });

        const db: Database = drizzle({
          connection: { url: `file:${file}` },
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
