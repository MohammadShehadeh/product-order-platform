# Product & Order Platform

Two NestJS services (products and orders), each with its own database, and a small Next.js admin UI.

> There is no authentication. It's an assignment, so every endpoint is open and nothing belongs to a user.

## Live demo

- Admin UI: [products](https://product-order-platform.mohammadshehadeh.com/products), [orders](https://product-order-platform.mohammadshehadeh.com/orders)
- API docs: [products](https://product-order-platform.mohammadshehadeh.com/api/products/docs), [orders](https://product-order-platform.mohammadshehadeh.com/api/orders/docs)

## Stack

- Turborepo, pnpm 11, Node 24
- Services: NestJS 12, Drizzle ORM with libSQL (SQLite locally, Turso on Vercel), zod, Swagger
- Web: Next.js 16, React 19, TanStack Query, Tailwind CSS 4, shadcn/ui
- Tests: Vitest and Supertest

| App             | Port | Role                                                           |
| --------------- | ---- | -------------------------------------------------------------- |
| `apps/products` | 3001 | Product CRUD                                                   |
| `apps/orders`   | 3002 | Order CRUD; calls products to check, price, and describe items |
| `apps/web`      | 3000 | Admin UI                                                       |

## Run

```sh
docker compose up --build
```

Or locally:

```sh
corepack enable
pnpm install
pnpm dev
```

Open <http://localhost:3000>. No `.env` is needed; each app's `.env.example` lists its variables and defaults. Swagger is at <http://localhost:3001/api/products/docs> and <http://localhost:3002/api/orders/docs>.

```sh
pnpm check-types
pnpm lint
pnpm test
pnpm --filter @app/orders db:generate   # after changing a schema
```

## How it works

- The browser only talks to the web app's origin. Pages read lists on the server; forms post to `/api/products` and `/api/orders`, which reach the services.
- Orders never reads the products database. It asks the products API (up to 100 IDs per request, 3 second timeout) and answers `503` if products is down.

## API

Every route is under `/api`. Lists return `{ items, total }` and take `?limit=` (1–100, default 20) and `?offset=`.

| Method   | Path                |                                                    |
| -------- | ------------------- | -------------------------------------------------- |
| `POST`   | `/api/products`     | Create                                             |
| `GET`    | `/api/products`     | List, newest first. `?ids=a,b` returns only those  |
| `GET`    | `/api/products/:id` | Get one                                            |
| `PATCH`  | `/api/products/:id` | Update                                             |
| `DELETE` | `/api/products/:id` | Delete                                             |
| `POST`   | `/api/orders`       | Create from `{ items: [{ productId, quantity }] }` |
| `GET`    | `/api/orders`       | List with product details, newest first            |
| `GET`    | `/api/orders/:id`   | Get one, with product details                      |
| `PATCH`  | `/api/orders/:id`   | Set a pending order to `completed` or `cancelled`  |
| `DELETE` | `/api/orders/:id`   | Delete                                             |

Errors look like `{ "statusCode": 409, "code": "ORDER_NOT_PENDING", "message": "..." }`. Codes: `VALIDATION_FAILED`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`, `ORDER_PRODUCTS_NOT_FOUND`, `ORDER_NOT_PENDING`, `PRODUCTS_SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.

## Data model

- `products`: id, name, description, price_cents, quantity, timestamps
- `orders`: id, status, total_cents, timestamps
- `order_items`: id, order_id (deleted with its order), product_id, quantity, unit_price_cents

`product_id` isn't a foreign key: products live in another database, so orders checks the IDs on create. The unit price is copied onto the order, so later price changes don't rewrite past orders. A product deleted since shows as `null`.

## Deploy to Vercel

`vercel.json` deploys all three apps as one project with [Vercel Services](https://vercel.com/docs/services) (Beta). `/api/products/*` and `/api/orders/*` go to the services, everything else to web, and server-side calls between apps use private service bindings.

Set these in Project Settings; Vercel provides the rest (`*_SERVICE_URL` from the bindings, `PORT`):

| Variable                                                | Value                                              |
| ------------------------------------------------------- | -------------------------------------------------- |
| `PRODUCTS_DATABASE_URL`, `PRODUCTS_DATABASE_AUTH_TOKEN` | Products Turso database (`libsql://...`) and token |
| `ORDERS_DATABASE_URL`, `ORDERS_DATABASE_AUTH_TOKEN`     | Orders Turso database and token                    |

## Decisions and trade-offs

The code follows the NestJS docs and first-party packages, with one zod schema per request for validation, types, and Swagger. Several choices exist only so the whole system deploys as one Vercel project; on a container platform (Docker, Kubernetes) most of them could go.

- **Web as a thin BFF.** The browser calls the web app's own `/api`; on Vercel the top-level rewrites route it to the services, and locally `next.config.ts` proxies it. One origin means no CORS and no service URLs in the browser, and page reads use private bindings. In a real system this could instead be an API gateway, a separate API domain with CORS, or a full BFF that also owns auth, depending on who else consumes the APIs.
- **`/api` prefix on every service route.** Vercel passes the original path to a service, so the services serve `/api/...` everywhere instead of stripping a prefix per environment.
- **Hoisted `node_modules`** (`nodeLinker: hoisted`). Vercel runs each service from `dist/` and only finds dependencies in the root `node_modules`.
- **SQLite locally, Turso on Vercel.** Vercel functions have no persistent disk. Turso is the same libSQL engine over HTTP, so the code only switches the client by URL. In production I'd pick a managed database per service (e.g. Postgres).
- **Migrations run on startup**, shipped inside `dist/`. Fine with one instance per database; with many instances they'd move to a deploy step.
- **Services share no code** and query Drizzle directly. A repository layer would only forward calls.

## Not included

- Auth and users
- Stock reservation: stock is informational; reducing it safely across two databases needs a saga
- Editing order items, and status or delete buttons in the UI (use Swagger)
- Rate limiting and metrics
- Product search in the order form, which offers the newest 100

## Tests

Products and orders e2e (orders with the products client stubbed), plus unit tests for the products client. Run them with `pnpm test`.
