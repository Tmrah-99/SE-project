#!/bin/sh
set -e

# The SQLite database lives in its own directory (a Docker volume), separate
# from prisma/schema.prisma, so schema updates in new images are always applied.
DATA_DIR="${DATA_DIR:-/app/data}"

echo "⚡ [Voltix Docker Entrypoint] Preparing environment..."
mkdir -p "$DATA_DIR"

# Sync schema (creates the SQLite database and tables if missing, adds new columns)
echo "📦 [Voltix Docker Entrypoint] Synchronizing Prisma database schema..."
npx prisma db push --skip-generate --accept-data-loss

# Auto-seed database on first run
if [ ! -f "$DATA_DIR/.seeded" ]; then
  echo "🌱 [Voltix Docker Entrypoint] Initializing database with seed data..."
  if node dist/seed/seed.js; then
    touch "$DATA_DIR/.seeded"
    echo "✅ [Voltix Docker Entrypoint] Database seeded successfully!"
  else
    echo "⚠️  [Voltix Docker Entrypoint] Seeding failed — will retry on next start."
  fi
fi

echo "🚀 [Voltix Docker Entrypoint] Starting application server..."
exec "$@"
