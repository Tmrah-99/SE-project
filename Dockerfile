# ==============================================================================
# ⚡ Voltix EV Platform — Production Unified Dockerfile
# Multi-stage build combining React Vite Frontend + Express/Prisma Backend
# ==============================================================================

# ── Stage 1: Build React Frontend ──
FROM node:20-alpine AS client-builder
WORKDIR /build/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

# ── Stage 2: Build Express Backend ──
FROM node:20-alpine AS server-builder
WORKDIR /build/server
RUN apk add --no-cache openssl

COPY server/package*.json ./
COPY server/prisma ./prisma/
RUN npm ci

COPY server/ ./
RUN npm run build

# ── Stage 3: Unified Production Runtime ──
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000
ENV DATABASE_URL="file:/app/data/dev.db"
ENV JWT_SECRET="voltix_ultra_secure_jwt_token_secret_key_2026_super_charged"
ENV JWT_EXPIRES_IN="7d"

# Install OpenSSL for Prisma engine compatibility on Alpine
RUN apk add --no-cache openssl

# Install production dependencies
COPY server/package*.json ./
RUN npm ci --omit=dev

# Copy Prisma schema and generate client
COPY server/prisma ./prisma/
RUN npx prisma generate

# Copy compiled backend code
COPY --from=server-builder /build/server/dist ./dist

# Copy built frontend assets to public directory for Express static serving
COPY --from=client-builder /build/client/dist ./public

# Copy entrypoint script
COPY docker-entrypoint.sh ./
# Strip Windows CRLF line endings (in case the repo was cloned with autocrlf)
RUN tr -d '\015' < docker-entrypoint.sh > /tmp/ep && mv /tmp/ep docker-entrypoint.sh && chmod +x docker-entrypoint.sh

# Expose HTTP port
EXPOSE 5000

# Mountable volume for SQLite database persistence
VOLUME ["/app/data"]

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "dist/index.js"]
