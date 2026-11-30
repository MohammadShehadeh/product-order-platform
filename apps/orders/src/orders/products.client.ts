import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../env.js';

// The products API's cap on `ids` and page size per request.
const MAX_IDS_PER_REQUEST = 100;
const REQUEST_TIMEOUT_MS = 3000;

export const productSummarySchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    priceCents: z.int().nonnegative(),
  })
  .meta({ id: 'ProductSummary' });

export type ProductSummary = z.infer<typeof productSummarySchema>;

const productPageSchema = z.object({ items: z.array(productSummarySchema) });

@Injectable()
export class ProductsClient {
  private readonly logger = new Logger(ProductsClient.name);
  private readonly baseUrl: string;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = config.get('PRODUCTS_SERVICE_URL', { infer: true });
  }

  async findByIds(ids: string[]): Promise<Map<string, ProductSummary>> {
    const uniqueIds = [...new Set(ids)];
    const pages: Promise<ProductSummary[]>[] = [];

    for (let i = 0; i < uniqueIds.length; i += MAX_IDS_PER_REQUEST) {
      pages.push(this.fetchPage(uniqueIds.slice(i, i + MAX_IDS_PER_REQUEST)));
    }

    const products = await Promise.all(pages);

    return new Map(products.flat().map((product) => [product.id, product]));
  }

  private async fetchPage(ids: string[]): Promise<ProductSummary[]> {
    const url = new URL('/api/products', this.baseUrl);
    url.searchParams.set('ids', ids.join(','));
    url.searchParams.set('limit', String(ids.length));

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`GET ${url.pathname} responded ${response.status}`);
      }

      return productPageSchema.parse(await response.json()).items;
    } catch (error) {
      this.logger.error(
        'Products service request failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw new ServiceUnavailableException({
        code: 'PRODUCTS_SERVICE_UNAVAILABLE',
        message: 'The products service is unavailable, try again shortly',
      });
    }
  }
}
