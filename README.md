# Product & Order Platform

Two NestJS services (products and orders) that talk over REST, each with its own SQLite database, and a small Next.js admin UI to try them.

> There is no authentication. It's an assignment, so every endpoint is open and nothing belongs to a user. A real app would need auth, permissions, and order ownership.

## Stack

- Turborepo, pnpm 11, Node 24
- Services: NestJS 12, Drizzle ORM with libSQL (SQLite), zod, Swagger
- Web: Next.js 16, React 19, TanStack Query, Tailwind CSS 4, shadcn/ui, react-hook-form
- Tests: Vitest and Supertest. Lint: oxlint (services), ESLint (web)

| App             | Port |                                                                                    |
| --------------- | ---- | ---------------------------------------------------------------------------------- |
| `apps/products` | 3001 | Product CRUD. Swagger at `/docs`                                                   |
| `apps/orders`   | 3002 | Order CRUD. Calls products to check, price, and describe items. Swagger at `/docs` |
| `apps/web`      | 3000 | Admin UI to add and view products and orders                                       |

`packages/eslint-config` and `packages/typescript-config` hold the web app's lint and TypeScript presets.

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

Then open <http://localhost:3000>. No `.env` is needed; every variable has a default:

| App      | Variable                                     | Default                                          |
| -------- | -------------------------------------------- | ------------------------------------------------ |
| products | `PORT`, `DATABASE_FILE`                      | `3001`, `data/products.db`                       |
| orders   | `PORT`, `DATABASE_FILE`                      | `3002`, `data/orders.db`                         |
| orders   | `PRODUCTS_SERVICE_URL`                       | `http://localhost:3001`                          |
| web      | `PRODUCTS_SERVICE_URL`, `ORDERS_SERVICE_URL` | `http://localhost:3001`, `http://localhost:3002` |

The browser only talks to the web app: it sends creates to `/api/products` and `/api/orders`, which `next.config.ts` proxies to the services. The web server reads lists straight from the `*_SERVICE_URL`s. Compose sets them to `http://products:3001` and `http://orders:3002`.

The services don't enable CORS. The browser never calls them from another origin: everything goes through the web app's `/api` paths, so every request is same-origin. A browser app on another domain would need CORS added back, with `app.enableCors({ origin })` in `main.ts`.

```sh
pnpm check-types
pnpm lint
pnpm test
pnpm --filter @app/orders db:generate   # after changing a schema
```

## How it works

```mermaid
flowchart LR
  Browser --> Web[web :3000]
  Web -- "/api/products" --> Products[products :3001]
  Web -- "/api/orders" --> Orders[orders :3002]
  Orders -- "GET /products?ids=..." --> Products
  Products --- PDB[(products.db)]
  Orders --- ODB[(orders.db)]
```

- Orders never reads the products database. It asks the products API for up to 100 IDs per request, with a 3 second timeout, and answers `503` if products is down.
- The web app renders lists on the server inside `Suspense`. Creates use TanStack Query's `useMutation`, then `router.refresh()`.
- Each route keeps its components and form schema in `_components/` beside its `page.tsx`. API calls live in `src/services`.

## Deploy to Vercel

`vercel.json` deploys the three apps as one project with [Vercel Services](https://vercel.com/docs/services) (Beta):

- `/api/products/*` goes to products and `/api/orders/*` to orders, with `/api` stripped. Everything else goes to web.
- Orders reaches products, and web reaches both, through service bindings that inject `PRODUCTS_SERVICE_URL` and `ORDERS_SERVICE_URL`. Those calls stay internal.
- Run all three like production with `vercel dev`.

## API

List endpoints return `{ items, total }` and take `?limit=` (1–100, default 20) and `?offset=`.

| Method   | Path            |                                                                |
| -------- | --------------- | -------------------------------------------------------------- |
| `POST`   | `/products`     | Create                                                         |
| `GET`    | `/products`     | List, newest first. `?ids=a,b` returns only those              |
| `GET`    | `/products/:id` | Get one                                                        |
| `PATCH`  | `/products/:id` | Update                                                         |
| `DELETE` | `/products/:id` | Delete                                                         |
| `POST`   | `/orders`       | Create from `{ items: [{ productId, quantity }] }`             |
| `GET`    | `/orders`       | List with product details, newest first                        |
| `GET`    | `/orders/:id`   | Get one, with product details                                  |
| `PATCH`  | `/orders/:id`   | Set a pending order to `completed` or `cancelled`              |
| `DELETE` | `/orders/:id`   | Delete                                                         |
| `GET`    | `/health`       | Both services. `200` when its own database answers, else `503` |

Orders' health check doesn't call products, so one service being down doesn't mark the other unhealthy.

Every error has this shape:

```json
{
  "statusCode": 409,
  "code": "ORDER_NOT_PENDING",
  "message": "Order is already completed; only pending orders can change status"
}
```

Codes: `VALIDATION_FAILED`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`, `ORDER_PRODUCTS_NOT_FOUND`, `ORDER_NOT_PENDING`, `PRODUCTS_SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.

## Data model

- `products`: id, name, description, price_cents, quantity, timestamps
- `orders`: id, status, total_cents, timestamps
- `order_items`: id, order_id (deleted with its order), product_id, quantity, unit_price_cents

Choices worth knowing:

- `product_id` isn't a foreign key, because products live in another database. Orders checks the IDs when an order is created.
- The unit price is copied onto the order, so later price changes don't affect past orders.
- Product details are fetched live when an order is read. A product deleted since shows as `null`.
- Money is stored in cents.
- Stock (`quantity`) is informational. Reducing it safely across two databases would need a saga.
- Order items can't be edited. Only the status changes, once.

## Decisions

- I followed the NestJS docs and [nestjs/agent-skills](https://github.com/nestjs/agent-skills), using the first-party config, Drizzle, Swagger, and Terminus packages.
- One zod schema per request does the validation, the types, and the Swagger docs.
- Migrations run on startup. That's fine with one instance per database.
- Services query Drizzle directly. A repository layer would only forward calls.
- The services share no code, so they deploy independently. Each keeps its own copy of the small error schema.

## Not included

- Auth and users
- Stock reservation
- Editing order items, and status or delete buttons in the UI (use Swagger)
- Rate limiting and metrics
- Product search in the order form, which offers the newest 100

## Tests

- Products e2e: CRUD, `?ids=` lookup, paging, validation, health
- Orders e2e, with the products client stubbed: totals, price snapshot, deleted and unknown products, status changes, delete, paging, the 503 case, health
- Products client unit tests: chunking, deduplication, failures turning into 503
