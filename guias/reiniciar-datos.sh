#!/bin/sh
# Deja la base `autoqr_guias` (solo desarrollo, contenedor de compose/dev.yml) como recién sembrada.
# Uso: ./reiniciar-datos.sh   (con la API de capturas parada o no: se reinicia sola al reconectar)
set -eu
API="$(cd "$(dirname "$0")/../../valeQR-api" && pwd)"
PSQL="docker exec autoqr-dev-postgres-1 psql -U postgres -v ON_ERROR_STOP=1"
$PSQL -c "DROP DATABASE IF EXISTS autoqr_guias WITH (FORCE)" -c "CREATE DATABASE autoqr_guias OWNER autoqr_owner" \
  -c "REVOKE CONNECT ON DATABASE autoqr_guias FROM PUBLIC" -c "GRANT CONNECT ON DATABASE autoqr_guias TO autoqr_owner, autoqr_app_login"
cd "$API"
export ADMIN_EMAIL="nadie@example.test"   # la migración crea un administrador de plataforma; se borra después
export DATABASE_URL="postgres://autoqr_app_login:dev-app@localhost:5432/autoqr_guias"
export MIGRATION_DATABASE_URL="postgres://autoqr_owner:dev-owner@localhost:5432/autoqr_guias"
pnpm exec tsx --env-file-if-exists=.env src/db/migrate-cli.ts
pnpm exec tsx --env-file-if-exists=.env src/db/seed-dev.ts
$PSQL -d autoqr_guias -c "DELETE FROM users WHERE email = 'nadie@example.test'"
