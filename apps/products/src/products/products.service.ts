import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq, inArray } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import { products, type ProductRow } from '../database/schema.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQuery } from './dto/list-products-query.dto.js';
import type { ProductResponse } from './dto/product-response.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';

function serializeProduct(row: ProductRow): ProductResponse {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function productNotFoundException(id: string): NotFoundException {
  return new NotFoundException({
    code: 'PRODUCT_NOT_FOUND',
    message: `Product ${id} not found`,
  });
}

@Injectable()
export class ProductsService {
  constructor(@InjectDrizzle() private readonly db: LibSQLDatabase) {}

  async create(dto: CreateProductDto): Promise<ProductResponse> {
    const [row] = await this.db.insert(products).values(dto).returning();

    return serializeProduct(row);
  }

  async findAll(query: ListProductsQuery): Promise<ProductResponse[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(query.ids ? inArray(products.id, query.ids) : undefined)
      .orderBy(desc(products.createdAt));

    return rows.map(serializeProduct);
  }

  async findOne(id: string): Promise<ProductResponse> {
    const [row] = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id));

    if (!row) throw productNotFoundException(id);

    return serializeProduct(row);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponse> {
    const [row] = await this.db
      .update(products)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    if (!row) throw productNotFoundException(id);

    return serializeProduct(row);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });

    if (deleted.length === 0) throw productNotFoundException(id);
  }
}
