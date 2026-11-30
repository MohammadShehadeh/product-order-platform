import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { errorResponseSchema } from '../error-response.filter.js';
import {
  createOrderSchema,
  type CreateOrderDto,
} from './dto/create-order.dto.js';
import {
  listOrdersQuerySchema,
  type ListOrdersQuery,
} from './dto/list-orders-query.dto.js';
import {
  orderPageSchema,
  orderResponseSchema,
  type OrderPage,
  type OrderResponse,
} from './dto/order-response.dto.js';
import {
  updateOrderSchema,
  type UpdateOrderDto,
} from './dto/update-order.dto.js';
import { OrdersService } from './orders.service.js';

const orderIdSchema = z.uuid();

@ApiTags('orders')
@ApiBadRequestResponse({
  description: 'VALIDATION_FAILED: the request failed validation',
  standardSchema: errorResponseSchema,
})
@ApiServiceUnavailableResponse({
  description:
    'PRODUCTS_SERVICE_UNAVAILABLE: the products service could not be reached',
  standardSchema: errorResponseSchema,
})
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Place an order',
    description:
      'Looks up every product in the products service, rejects unknown IDs, and stores each unit price as it is now.',
  })
  @ApiCreatedResponse({ standardSchema: orderResponseSchema })
  @ApiBadRequestResponse({
    description:
      'VALIDATION_FAILED, or ORDER_PRODUCTS_NOT_FOUND when a product ID does not exist',
    standardSchema: errorResponseSchema,
  })
  create(
    @Body({ schema: createOrderSchema }) dto: CreateOrderDto,
  ): Promise<OrderResponse> {
    return this.ordersService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List a page of orders with product details, newest first',
  })
  @ApiOkResponse({ standardSchema: orderPageSchema })
  findAll(
    @Query({ schema: listOrdersQuerySchema }) query: ListOrdersQuery,
  ): Promise<OrderPage> {
    return this.ordersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order with product details' })
  @ApiOkResponse({ standardSchema: orderResponseSchema })
  @ApiNotFoundResponse({
    description: 'ORDER_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  findOne(
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<OrderResponse> {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Complete or cancel a pending order',
    description: 'Items are immutable once placed; only the status changes.',
  })
  @ApiOkResponse({ standardSchema: orderResponseSchema })
  @ApiNotFoundResponse({
    description: 'ORDER_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  @ApiConflictResponse({
    description: 'ORDER_NOT_PENDING: the order is no longer pending',
    standardSchema: errorResponseSchema,
  })
  update(
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: updateOrderSchema }) dto: UpdateOrderDto,
  ): Promise<OrderResponse> {
    return this.ordersService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an order and its items' })
  @ApiNoContentResponse({ description: 'The order was deleted' })
  @ApiNotFoundResponse({
    description: 'ORDER_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  remove(@Param('id', { schema: orderIdSchema }) id: string): Promise<void> {
    return this.ordersService.remove(id);
  }
}
