# Product & Order Platform

Two NestJS services (products and orders) that talk over REST, and a small Next.js admin UI to try them. Each service has its own SQLite database.

> There is no authentication or authorization. It's an assignment, so every endpoint is open and nothing belongs to a user. A real app would need auth, permissions, and order ownership.

## Stack

- Turborepo, pnpm 11, Node 24
- Services: NestJS 12, Drizzle ORM with libSQL (SQLite), zod, Swagger
- Web: Next.js 16, React 19, TanStack Query, Tailwind CSS 4, shadcn/ui, react-hook-form
- Tests: Vitest and Supertest. Lint: oxlint (services), ESLint (web)

## Apps

| App | Port | Description |
| --- | --- | --- |
| `apps/products` | 3001 | Product CRUD. Docs at `/docs` |
| `apps/orders` | 3002 | Order CRUD. Calls products to check, price, and describe items. Docs at `/docs` |
| `apps/web` | 3000 | Admin UI to add and view products and orders |

Shared packages:

- `packages/eslint-config`, `packages/typescript-config`: shared lint and TypeScript presets.

## Run

With Docker:

```sh
docker compose up --build
```

- UI: <http://localhost:3000>
- Products docs: <http://localhost:3001/docs>
- Orders docs: <http://localhost:3002/docs>

Locally:

```sh
corepack enable
pnpm install
pnpm dev
```

No `.env` is needed. The defaults are in each app's `.env.example`.

| App | Variable | Default |
| --- | --- | --- |
| products, orders | `CORS_ORIGIN` | `http://localhost:3000` |
| products | `PORT`, `DATABASE_FILE` | `3001`, `data/products.db` |
| orders | `PORT`, `DATABASE_FILE` | `3002`, `data/orders.db` |
| orders | `PRODUCTS_SERVICE_URL` | `http://localhost:3001` |
| web | `NEXT_PUBLIC_PRODUCTS_API_URL`, `NEXT_PUBLIC_ORDERS_API_URL` | `http://localhost:3001`, `http://localhost:3002` |

The web app talks to the services only through the public `NEXT_PUBLIC_` URLs, from both its server and the browser. They are set at build time. Docker Compose sets them to `host.docker.internal`, so they work from the browser and from inside the web container.

Other scripts:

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
  Web -- browser --> Products[products :3001]
  Web -- browser --> Orders[orders :3002]
  Orders -- "GET /products?ids=..." --> Products
  Products --- PDB[(products.db)]
  Orders --- ODB[(orders.db)]
```

- Orders never reads the products database. It asks the products API.
- The web app renders lists on the server, streamed in with `Suspense`. Creates run in the browser with TanStack Query's `useMutation`, then `router.refresh()` re-renders the lists. Both services allow the web origin through CORS.
- Each route keeps its own components and form schema in a `_components/` folder beside its `page.tsx`. API calls live in `src/services`.
- Orders fetches all the products it needs in one call (`?ids=`, up to 100 per request), with a 3 second timeout. If products is down, orders answers `503`.
- In production, orders would reach products over an internal address (Kubernetes service DNS or a private zone) for low latency and no public traffic. Compose does the same with `http://products:3001`.

## API

Products:

| Method | Path | |
| --- | --- | --- |
| `POST` | `/products` | Create |
| `GET` | `/products` | List a page: `{ items, total }`. `?limit=` (1–100, default 20) and `?offset=`. `?ids=a,b` returns only those |
| `GET` | `/products/:id` | Get one |
| `PATCH` | `/products/:id` | Update |
| `DELETE` | `/products/:id` | Delete |
| `GET` | `/health` | `200` when the database answers, else `503` |

Orders:

| Method | Path | |
| --- | --- | --- |
| `POST` | `/orders` | Create from `{ items: [{ productId, quantity }] }` |
| `GET` | `/orders` | List a page with product details: `{ items, total }`. `?limit=` (1–100, default 20) and `?offset=` |
| `GET` | `/orders/:id` | Get one, with product details |
| `PATCH` | `/orders/:id` | Set status to `completed` or `cancelled` (pending orders only) |
| `DELETE` | `/orders/:id` | Delete |
| `GET` | `/health` | `200` when its own database answers, else `503`. It doesn't check products, so one service being down doesn't mark the other unhealthy |

Every error looks like this:

```json
{ "statusCode": 409, "code": "ORDER_NOT_PENDING", "message": "Order is already completed; only pending orders can change status" }
```

The codes are `VALIDATION_FAILED`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`, `ORDER_PRODUCTS_NOT_FOUND`, `ORDER_NOT_PENDING`, `PRODUCTS_SERVICE_UNAVAILABLE`, and `INTERNAL_ERROR`.

## Data model

- `products`: id, name, description, price_cents, quantity, timestamps
- `orders`: id, status, total_cents, timestamps
- `order_items`: id, order_id (deleted with its order), product_id, quantity, unit_price_cents

Some choices worth knowing:

- `product_id` isn't a foreign key, because products live in another database. Orders checks the IDs when an order is created.
- The unit price is copied onto the order, so later price changes don't affect past orders.
- Product details are fetched live when an order is read. A product deleted since shows as `null`.
- Money is stored in cents.
- Stock (`quantity`) is informational. Orders don't reduce it, because doing that safely across two databases needs a saga.
- Order items can't be edited. Only the status changes, once.

## Decisions

- I followed the NestJS docs and [nestjs/agent-skills](https://github.com/nestjs/agent-skills), using the first-party config, Drizzle, and Swagger packages.
- One zod schema per request does the validation, the types, and the Swagger docs.
- Migrations run on startup. That's fine with one instance per database.
- Services query Drizzle directly. A repository layer would only forward calls.
- The services share no code. Each one defines its own copy of the small error response schema, so they deploy independently.

## Not included

- Auth and users
- Stock reservation
- Editing order items, and status or delete buttons in the UI (use Swagger)
- Rate limiting, metrics
- Searching products in the order form: it offers the newest 100

## Tests

- Products e2e: CRUD, `?ids=` lookup, paging, validation, health
- Orders e2e, with the products client stubbed: totals, price snapshot, deleted and unknown products, status changes, delete, paging, the 503 case, and health
- Products client unit tests: chunking, deduplication, and failures turning into 503
