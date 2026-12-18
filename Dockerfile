FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY client/package*.json ./
RUN npm ci
COPY client ./
RUN npm run build

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci
COPY backend/tsconfig.json ./
COPY backend/src ./src
COPY backend/scripts ./scripts
RUN npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/src/database/schema.sql ./src/database/schema.sql
COPY --from=web --chown=node:node /web/dist ./public
RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
EXPOSE 4000
CMD ["sh", "-c", "node scripts/migrate.mjs && exec node dist/server.js"]
