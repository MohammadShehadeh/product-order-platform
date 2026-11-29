import { Module } from '@nestjs/common';

@Module({
  providers: [
    {
      provide: 'DATABASE',
      useFactory: () => {},
    },
  ],
  exports: ['DATABASE'],
})
export class DatabaseModule {}
