#!/usr/bin/env sh
set -e

echo "[entrypoint] Starting container in $NODE_ENV mode on port ${PORT:-3000}"
echo "[entrypoint] DATABASE_URL=${DATABASE_URL}"

# Ensure Prisma client is generated (in case)
if [ -f "/app/node_modules/.bin/prisma" ]; then
  echo "[entrypoint] Prisma CLI found."
else
  echo "[entrypoint] Prisma CLI missing, installing temporarily..."
  npm i -g prisma@latest || true
fi

# Run Prisma migrations (if available), otherwise push schema
if [ -d "/app/prisma/migrations" ] && [ "$(ls -A /app/prisma/migrations 2>/dev/null)" ]; then
  echo "[entrypoint] Applying Prisma migrations..."
  npx prisma migrate deploy || echo "[entrypoint] migrate deploy failed or no migrations to apply"
else
  echo "[entrypoint] No migrations found. Running prisma db push..."
  npx prisma db push || echo "[entrypoint] prisma db push failed"
fi

# Ensure uploads directory exists (mounted volume expected at /app/uploads)
UPLOADS_DIR=${UPLOADS_DIR:-/app/uploads}
echo "[entrypoint] Ensuring uploads dir exists: $UPLOADS_DIR"
mkdir -p "$UPLOADS_DIR"
chmod 755 "$UPLOADS_DIR" || true

# Start the production server
echo "[entrypoint] Starting server..."
exec node server.prod.cjs
