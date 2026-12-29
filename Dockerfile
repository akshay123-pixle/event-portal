FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --no-audit --no-fund
COPY apps apps
RUN npm run build

FROM node:24-slim
WORKDIR /app
# Prisma's migration tool needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --workspace @event-portal/api --no-audit --no-fund && npm cache clean --force
# The source is included because the demo data script runs from it.
COPY --from=build /app/apps/api apps/api
COPY --from=build /app/apps/web/dist apps/web/dist
RUN mkdir apps/api/uploads && chown node:node apps/api/uploads

ENV NODE_ENV=production
USER node
WORKDIR /app/apps/api
EXPOSE 4000
# Both steps before the server are safe to repeat: finished migrations and existing data are kept.
CMD ["sh", "-c", "node ../../node_modules/prisma/build/index.js migrate deploy && node --import tsx prisma/seed.ts && exec node dist/server.js"]
