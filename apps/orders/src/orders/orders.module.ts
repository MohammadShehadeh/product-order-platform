import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { ProductsClient } from './products.client';

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, ProductsClient],
})
export class OrdersModule {}
