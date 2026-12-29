FROM node:24-slim AS base
WORKDIR /app
# Prisma's migration tool needs OpenSSL, and picks its version while packages are installed.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

FROM base AS build
ENV NPM_CONFIG_FETCH_RETRIES=5 NPM_CONFIG_AUDIT=false NPM_CONFIG_FUND=false
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# npm skips optional packages that fail to download without an error, and the photo and password
# libraries depend on some. Loading both here stops the build instead of breaking the server later.
RUN npm ci && node -e "require('sharp'); require('@node-rs/argon2')"
COPY apps apps
RUN npm run build && npm prune --omit=dev

FROM base
COPY --from=build /app/package.json /app/tsconfig.base.json ./
COPY --from=build /app/node_modules node_modules
# The API's source is included because the demo data script runs from it.
COPY --from=build /app/apps/api apps/api
COPY --from=build /app/apps/web/dist apps/web/dist
RUN mkdir apps/api/uploads && chown node:node apps/api/uploads

ENV NODE_ENV=production
USER node
WORKDIR /app/apps/api
EXPOSE 4000
# Both steps before the server are safe to repeat: finished migrations and existing data are kept.
CMD ["sh", "-c", "node ../../node_modules/prisma/build/index.js migrate deploy && node --import tsx prisma/seed.ts && exec node dist/server.js"]
