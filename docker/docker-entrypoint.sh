#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "Applying pending Prisma migrations..."
  pnpm prisma migrate deploy
fi

exec "$@"
