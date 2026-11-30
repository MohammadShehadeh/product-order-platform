# Build from the repo root: docker build -f apps/web/Dockerfile .
FROM node:24-alpine AS base
ENV CI=true
RUN corepack enable
WORKDIR /repo

# Keep only this app and its workspace dependencies, so unrelated changes
# don't invalidate the install layer.
FROM base AS prune
RUN npm install -g turbo@2.11.13
COPY . .
RUN turbo prune @app/web --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY --from=prune /repo/out/full/ .
# The /api proxy in next.config.js is fixed at build time.
ARG PRODUCTS_SERVICE_URL
ARG ORDERS_SERVICE_URL
RUN pnpm --filter @app/web build

FROM node:24-alpine
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
