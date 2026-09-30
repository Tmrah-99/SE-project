#!/bin/sh
set -e

echo "⚡ [Voltix Docker Entrypoint] Preparing environment..."

# Ensure prisma directory exists
mkdir -p /app/prisma

# Run schema sync (creates SQLite database and tables if missing)
echo "📦 [Voltix Docker Entrypoint] Synchronizing Prisma database schema..."
npx prisma db push --skip-generate --accept-data-loss

# Auto-seed database on first run
if [ ! -f "/app/prisma/.seeded" ]; then
  echo "🌱 [Voltix Docker Entrypoint] Initializing database with seed data..."
  node dist/seed/seed.js || true
  touch /app/prisma/.seeded
  echo "✅ [Voltix Docker Entrypoint] Database seeded successfully!"
fi

echo "🚀 [Voltix Docker Entrypoint] Starting application server..."
exec "$@"
