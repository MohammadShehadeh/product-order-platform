import { Test } from '@nestjs/testing';
import {
  ServiceUnavailableException,
  type INestApplication,
} from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { configureApp } from '../src/configure-app.js';
import { AppModule } from '../src/app.module.js';
import {
  ProductsClient,
  type ProductSummary,
} from '../src/orders/products.client.js';

const MUG: ProductSummary = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Mug',
  priceCents: 1299,
};
const TEA: ProductSummary = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Tea',
  priceCents: 500,
};
const UNKNOWN_PRODUCT_ID = '33333333-3333-4333-8333-333333333333';

const catalog = new Map<string, ProductSummary>();
const productsClient = {
  findByIds: vi.fn(async (ids: string[]) => {
    const found = ids.flatMap((id) => catalog.get(id) ?? []);
    return new Map(found.map((product) => [product.id, product]));
  }),
};

describe('Orders API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ProductsClient)
      .useValue(productsClient)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    catalog.clear();
    catalog.set(MUG.id, MUG);
    catalog.set(TEA.id, TEA);
  });

  afterAll(async () => {
    await app.close();
  });

  it('should price an order from the products service and total it', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [
          { productId: MUG.id, quantity: 2 },
          { productId: TEA.id, quantity: 1 },
        ],
      })
      .expect(201);

    expect(res.body).toMatchObject({ status: 'pending', totalCents: 3098 });
    expect(res.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productId: MUG.id,
          unitPriceCents: 1299,
          lineTotalCents: 2598,
          product: MUG,
        }),
      ]),
    );
  });

  it('should keep the order price and show deleted products as null', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [
          { productId: MUG.id, quantity: 1 },
          { productId: TEA.id, quantity: 1 },
        ],
      });

    catalog.set(MUG.id, { ...MUG, priceCents: 9999 });
    catalog.delete(TEA.id);

    const res = await request(app.getHttpServer())
      .get(`/api/orders/${created.body.id}`)
      .expect(200);

    const mugItem = res.body.items.find(
      (item: { productId: string }) => item.productId === MUG.id,
    );
    const teaItem = res.body.items.find(
      (item: { productId: string }) => item.productId === TEA.id,
    );

    expect(res.body.totalCents).toBe(1799);
    expect(mugItem).toMatchObject({
      unitPriceCents: 1299,
      product: { priceCents: 9999 },
    });
    expect(teaItem).toMatchObject({ unitPriceCents: 500, product: null });
  });

  it('should reject unknown products with 400 and store nothing', async () => {
    const before = await request(app.getHttpServer()).get('/api/orders');

    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [
          { productId: MUG.id, quantity: 1 },
          { productId: UNKNOWN_PRODUCT_ID, quantity: 1 },
        ],
      })
      .expect(400);

    expect(res.body.code).toBe('ORDER_PRODUCTS_NOT_FOUND');
    expect(res.body.message).toContain(UNKNOWN_PRODUCT_ID);

    const after = await request(app.getHttpServer()).get('/api/orders');
    expect(after.body.total).toBe(before.body.total);
  });

  it('should list orders a page at a time, newest first', async () => {
    for (const quantity of [1, 2, 3]) {
      await request(app.getHttpServer())
        .post('/api/orders')
        .send({ items: [{ productId: MUG.id, quantity }] })
        .expect(201);
    }

    const all = await request(app.getHttpServer())
      .get('/api/orders')
      .expect(200);
    const page = await request(app.getHttpServer())
      .get('/api/orders')
      .query({ limit: 2, offset: 1 })
      .expect(200);

    expect(page.body.total).toBe(all.body.total);
    expect(page.body.items.map((order: { id: string }) => order.id)).toEqual(
      all.body.items.slice(1, 3).map((order: { id: string }) => order.id),
    );

    await request(app.getHttpServer())
      .get('/api/orders')
      .query({ limit: 101 })
      .expect(400);
  });

  it('should report healthy when the database answers', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('ok'));
  });

  it('should move a pending order to a final status only once', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({ items: [{ productId: MUG.id, quantity: 1 }] });
    const id: string = created.body.id;

    await request(app.getHttpServer())
      .patch(`/api/orders/${id}`)
      .send({ status: 'completed' })
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('completed'));

    await request(app.getHttpServer())
      .patch(`/api/orders/${id}`)
      .send({ status: 'cancelled' })
      .expect(409)
      .expect((res) => expect(res.body.code).toBe('ORDER_NOT_PENDING'));

    await request(app.getHttpServer())
      .patch(`/api/orders/${id}`)
      .send({ status: 'pending' })
      .expect(400);
  });

  it('should delete an order', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({ items: [{ productId: MUG.id, quantity: 1 }] });

    await request(app.getHttpServer())
      .delete(`/api/orders/${created.body.id}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/orders/${created.body.id}`)
      .expect(404)
      .expect((res) => expect(res.body.code).toBe('ORDER_NOT_FOUND'));
  });

  it('should answer 503 when the products service is down', async () => {
    productsClient.findByIds.mockRejectedValueOnce(
      new ServiceUnavailableException({
        code: 'PRODUCTS_SERVICE_UNAVAILABLE',
        message: 'down',
      }),
    );

    await request(app.getHttpServer())
      .post('/api/orders')
      .send({ items: [{ productId: MUG.id, quantity: 1 }] })
      .expect(503)
      .expect((res) =>
        expect(res.body.code).toBe('PRODUCTS_SERVICE_UNAVAILABLE'),
      );
  });

  it('should reject invalid input with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/orders')
      .send({ items: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [
          { productId: MUG.id, quantity: 1 },
          { productId: MUG.id, quantity: 2 },
        ],
      })
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/orders/not-a-uuid')
      .expect(400);
  });
});
