#!/bin/sh
set -e

# GA4 public config. An explicitly empty primary value disables the legacy alias.
generate_ga_config() {
  local id="${GA_MEASUREMENT_ID-${VITE_GA_MEASUREMENT_ID-}}"
  case "$id" in
    G-[A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9]) ;;
    *) id='' ;;
  esac
  rm -f /run/kage-ga4.json || return 1
  printf '{"measurementId":"%s"}\n' "$id" > /run/kage-ga4.json.tmp &&
    chmod 644 /run/kage-ga4.json.tmp &&
    mv -f /run/kage-ga4.json.tmp /run/kage-ga4.json
}

generate_ga_config || echo "Configuration GA4 indisponible" >&2

cd /app/backend

echo "⏳ Attente MySQL…"
node scripts/waitForDb.js

echo "📦 Migrations SQL…"
node src/db/migrate.js

# Catalogues V2 (cartes, talents, battle pass) — idempotents, sans compte démo.
# Échappatoire : SKIP_V2_SEEDS=1 pour sauter (debug / maintenance).
if [ "${SKIP_V2_SEEDS:-0}" = "1" ]; then
  echo "⏭  Seeds catalogues V2 ignorés (SKIP_V2_SEEDS=1)"
else
  echo "🌱 Seeds catalogues V2 (idempotents)…"
  npm run db:seed-v2
fi


echo "🦅 Démarrage API (port ${PORT:-3000})…"
node src/index.js &

echo "🌐 Démarrage Nginx (port 80)…"
exec nginx -g 'daemon off;'
