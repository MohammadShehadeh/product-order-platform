import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Env } from '../env.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const file = config.get('DATABASE_FILE', { infer: true });
        mkdirSync(dirname(file), { recursive: true });

        const db = drizzle({ connection: { url: `file:${file}` } });
        await migrate(db, {
          migrationsFolder: join(import.meta.dirname, '../../drizzle'),
        });

        return { db };
      },
    }),
  ],
})
export class DatabaseModule {}
