# ==============================================================================
# ⚡ Voltix Backend API — Standalone Production Dockerfile
# ==============================================================================

# ── Stage 1: Build ──
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: Production Runtime ──
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000
ENV DATABASE_URL="file:/app/data/dev.db"
ENV JWT_SECRET="voltix_ultra_secure_jwt_token_secret_key_2026_super_charged"
ENV JWT_EXPIRES_IN="7d"

RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci --omit=dev

COPY prisma ./prisma/
RUN npx prisma generate

COPY --from=builder /app/dist ./dist
COPY docker-entrypoint.sh ./
# Strip Windows CRLF line endings (in case the repo was cloned with autocrlf)
RUN tr -d '\015' < docker-entrypoint.sh > /tmp/ep && mv /tmp/ep docker-entrypoint.sh && chmod +x docker-entrypoint.sh

EXPOSE 5000
VOLUME ["/app/data"]

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "dist/index.js"]
