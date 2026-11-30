import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../env.js';
import { ProductsClient } from './products.client.js';

const MUG = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Mug',
  priceCents: 1299,
  quantity: 4,
};

function createClient(): ProductsClient {
  return new ProductsClient(
    new ConfigService<Env, true>({
      PRODUCTS_SERVICE_URL: 'http://products.test',
    }),
  );
}

// A Response body can be read once, so each call gets a fresh one.
function stubFetch(respond: () => Response | Error) {
  const fetchMock = vi.fn(async (_url: URL) => {
    const response = respond();
    if (response instanceof Error) throw response;

    return response;
  });

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

describe('ProductsClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should fetch each product once and key them by ID', async () => {
    const fetchMock = stubFetch(() =>
      Response.json({ items: [MUG], total: 1 }),
    );

    const products = await createClient().findByIds([MUG.id, MUG.id]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0].searchParams.get('ids')).toBe(MUG.id);
    expect(fetchMock.mock.calls[0]?.[0].searchParams.get('limit')).toBe('1');
    expect(products.get(MUG.id)).toEqual({
      id: MUG.id,
      name: 'Mug',
      priceCents: 1299,
    });
  });

  it('should not call the products service when there are no IDs', async () => {
    const fetchMock = stubFetch(() => Response.json({ items: [], total: 0 }));

    const products = await createClient().findByIds([]);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(products.size).toBe(0);
  });

  it('should split large lookups into requests of at most 100 IDs', async () => {
    const fetchMock = stubFetch(() => Response.json({ items: [], total: 0 }));
    const ids = Array.from({ length: 150 }, () => crypto.randomUUID());

    await createClient().findByIds(ids);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['the request fails', () => new TypeError('fetch failed')],
    ['the service errors', () => new Response(null, { status: 500 })],
    [
      'the body is malformed',
      () => Response.json({ items: [{ id: 'nope' }], total: 1 }),
    ],
  ])('should throw 503 when %s', async (_case, respond) => {
    stubFetch(respond);

    await expect(createClient().findByIds([MUG.id])).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
