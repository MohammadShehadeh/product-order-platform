import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const orderStatuses = ['pending', 'completed', 'cancelled'] as const;

export const orders = sqliteTable('orders', {
  id: text().primaryKey(),
  status: text({ enum: orderStatuses }).notNull().default('pending'),
  totalCents: integer('total_cents').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const orderItems = sqliteTable(
  'order_items',
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    // Not a foreign key: products live in the products service's database.
    productId: text('product_id').notNull(),
    quantity: integer().notNull(),
    // Price at order time, so later price changes don't rewrite past orders.
    unitPriceCents: integer('unit_price_cents').notNull(),
  },
  (table) => [index('order_items_order_id_idx').on(table.orderId)],
);

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));

export type OrderStatus = (typeof orderStatuses)[number];
export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
