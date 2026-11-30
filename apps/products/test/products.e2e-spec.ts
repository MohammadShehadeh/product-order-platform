import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { configureApp } from '../src/configure-app.js';
import { AppModule } from '../src/app.module.js';

const MUG = { name: 'Mug', priceCents: 1299, quantity: 10 };
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

describe('Products API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should create, read, update and delete a product', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .send(MUG)
      .expect(201);

    expect(created.body).toMatchObject({ ...MUG, description: null });
    const id: string = created.body.id;

    await request(app.getHttpServer())
      .get(`/api/products/${id}`)
      .expect(200)
      .expect((res) => expect(res.body.name).toBe('Mug'));

    await request(app.getHttpServer())
      .patch(`/api/products/${id}`)
      .send({ priceCents: 999 })
      .expect(200)
      .expect((res) => expect(res.body.priceCents).toBe(999));

    await request(app.getHttpServer())
      .delete(`/api/products/${id}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/products/${id}`)
      .expect(404)
      .expect((res) => expect(res.body.code).toBe('PRODUCT_NOT_FOUND'));
  });

  it('should fetch only the requested products when ids are given', async () => {
    const a = await request(app.getHttpServer())
      .post('/api/products')
      .send({ ...MUG, name: 'A' });
    await request(app.getHttpServer())
      .post('/api/products')
      .send({ ...MUG, name: 'B' });

    const res = await request(app.getHttpServer())
      .get('/api/products')
      .query({ ids: `${a.body.id},${MISSING_ID}` })
      .expect(200);

    expect(
      res.body.items.map((product: { name: string }) => product.name),
    ).toEqual(['A']);
    expect(res.body.total).toBe(1);
  });

  it('should list products a page at a time, newest first', async () => {
    for (const name of ['P1', 'P2', 'P3']) {
      await request(app.getHttpServer())
        .post('/api/products')
        .send({ ...MUG, name })
        .expect(201);
    }

    const all = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);
    const page = await request(app.getHttpServer())
      .get('/api/products')
      .query({ limit: 2, offset: 1 })
      .expect(200);

    expect(page.body.total).toBe(all.body.total);
    expect(
      page.body.items.map((product: { id: string }) => product.id),
    ).toEqual(
      all.body.items.slice(1, 3).map((product: { id: string }) => product.id),
    );

    await request(app.getHttpServer())
      .get('/api/products')
      .query({ limit: 0 })
      .expect(400);
  });

  it('should report healthy when the database answers', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('ok'));
  });

  it('should reject invalid input with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .send({ ...MUG, priceCents: 12.5, unknown: true })
      .expect(400)
      .expect((res) =>
        expect(res.body).toMatchObject({
          statusCode: 400,
          code: 'VALIDATION_FAILED',
        }),
      );

    await request(app.getHttpServer())
      .get('/api/products/not-a-uuid')
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/products/${MISSING_ID}`)
      .send({})
      .expect(400);
  });
});
