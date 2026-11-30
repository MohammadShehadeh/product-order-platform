# Build from the repo root: docker build -f apps/orders/Dockerfile .
FROM node:24-alpine AS base
ENV CI=true
RUN corepack enable
WORKDIR /repo

# Keep only this app and its workspace dependencies, so unrelated changes
# don't invalidate the install layer.
FROM base AS prune
RUN npm install -g turbo@2.11.13
COPY . .
RUN turbo prune @app/orders --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY --from=prune /repo/out/full/ .
RUN pnpm --filter @app/orders build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --store-dir /pnpm/store

FROM node:24-alpine
ENV NODE_ENV=production
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/apps/orders /repo/apps/orders
RUN mkdir /data && chown node:node /data
WORKDIR /repo/apps/orders
USER node
EXPOSE 3002
CMD ["node", "dist/main.js"]
