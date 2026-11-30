import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.module.js';
import {
  orderItems,
  orders,
  type OrderItemRow,
  type OrderRow,
} from '../database/schema.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import type { ListOrdersQuery } from './dto/list-orders-query.dto.js';
import type { OrderPage, OrderResponse } from './dto/order-response.dto.js';
import type { UpdateOrderDto } from './dto/update-order.dto.js';
import { ProductsClient, type ProductSummary } from './products.client.js';

interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

type NewOrderItem = typeof orderItems.$inferInsert;

function serializeOrder(
  order: OrderWithItems,
  productsById: Map<string, ProductSummary>,
): OrderResponse {
  return {
    id: order.id,
    status: order.status,
    totalCents: order.totalCents,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.unitPriceCents * item.quantity,
      product: productsById.get(item.productId) ?? null,
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

function orderNotFoundException(id: string): NotFoundException {
  return new NotFoundException({
    code: 'ORDER_NOT_FOUND',
    message: `Order ${id} not found`,
  });
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly productsClient: ProductsClient,
  ) {}

  async create(dto: CreateOrderDto): Promise<OrderResponse> {
    const productsById = await this.productsClient.findByIds(
      dto.items.map((item) => item.productId),
    );

    const orderId = crypto.randomUUID();
    const items: NewOrderItem[] = [];
    const unknownProductIds: string[] = [];

    for (const item of dto.items) {
      const product = productsById.get(item.productId);

      if (!product) {
        unknownProductIds.push(item.productId);
        continue;
      }

      items.push({ ...item, orderId, unitPriceCents: product.priceCents });
    }

    if (unknownProductIds.length > 0) {
      throw new BadRequestException({
        code: 'ORDER_PRODUCTS_NOT_FOUND',
        message: `Unknown product IDs: ${unknownProductIds.join(', ')}`,
      });
    }

    const totalCents = items.reduce(
      (sum, item) => sum + item.unitPriceCents * item.quantity,
      0,
    );

    await this.db.batch([
      this.db.insert(orders).values({ id: orderId, totalCents }),
      this.db.insert(orderItems).values(items),
    ]);

    return serializeOrder(await this.findOrderWithItems(orderId), productsById);
  }

  async findAll(query: ListOrdersQuery): Promise<OrderPage> {
    const [rows, total] = await Promise.all([
      this.db.query.orders.findMany({
        with: { items: true },
        orderBy: [desc(orders.createdAt), desc(orders.id)],
        limit: query.limit,
        offset: query.offset,
      }),
      this.db.$count(orders),
    ]);

    const productsById = await this.productsClient.findByIds(
      rows.flatMap((order) => order.items.map((item) => item.productId)),
    );

    return {
      items: rows.map((order) => serializeOrder(order, productsById)),
      total,
    };
  }

  async findOne(id: string): Promise<OrderResponse> {
    const order = await this.findOrderWithItems(id);

    const productsById = await this.productsClient.findByIds(
      order.items.map((item) => item.productId),
    );

    return serializeOrder(order, productsById);
  }

  async update(id: string, dto: UpdateOrderDto): Promise<OrderResponse> {
    const [updated] = await this.db
      .update(orders)
      .set({ status: dto.status, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.status, 'pending')))
      .returning({ id: orders.id });

    if (!updated) {
      const existing = await this.db.query.orders.findFirst({
        where: eq(orders.id, id),
        columns: { status: true },
      });

      if (!existing) throw orderNotFoundException(id);

      throw new ConflictException({
        code: 'ORDER_NOT_PENDING',
        message: `Order is already ${existing.status}; only pending orders can change status`,
      });
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(orders)
      .where(eq(orders.id, id))
      .returning({ id: orders.id });

    if (deleted.length === 0) throw orderNotFoundException(id);
  }

  private async findOrderWithItems(id: string): Promise<OrderWithItems> {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: { items: true },
    });

    if (!order) throw orderNotFoundException(id);

    return order;
  }
}
