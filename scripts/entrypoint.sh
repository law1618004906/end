#!/usr/bin/env sh
set -e

echo "[entrypoint] Starting container in $NODE_ENV mode on port ${PORT:-3000}"

# Prefer App Service persisted DB if present (mounted at /home/site/wwwroot)
APP_SERVICE_DB="/home/site/wwwroot/prisma-data/production.db"
if [ -f "$APP_SERVICE_DB" ]; then
  export DATABASE_URL="file:$APP_SERVICE_DB"
  echo "[entrypoint] Found App Service DB at $APP_SERVICE_DB. Using DATABASE_URL=$DATABASE_URL"
  # Ensure in-container prisma-data path exists and point it to the persisted file
  mkdir -p /app/prisma-data
  if [ -e /app/prisma-data/production.db ]; then
    rm -f /app/prisma-data/production.db || true
  fi
  ln -sf "$APP_SERVICE_DB" /app/prisma-data/production.db || true
  chmod 644 "$APP_SERVICE_DB" || true
else
  # Ensure DATABASE_URL is set to the in-container path if not provided
  if [ -z "${DATABASE_URL:-}" ]; then
    export DATABASE_URL="file:/app/prisma-data/production.db"
    echo "[entrypoint] DATABASE_URL was empty, defaulting to $DATABASE_URL"
  else
    echo "[entrypoint] DATABASE_URL=${DATABASE_URL}"
  fi
fi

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

# Ensure prisma-data exists and is writable
mkdir -p /app/prisma-data
chmod 755 /app/prisma-data || true

# Start the production server
echo "[entrypoint] Starting server..."
exec node server.prod.cjs
