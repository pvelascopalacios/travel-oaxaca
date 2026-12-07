#!/usr/bin/env bash
# Restaura un respaldo EN LA BASE ACTUAL (borra lo que haya). Uso:  ./restaurar.sh respaldos/andanza-AAAAMMDD-HHMMSS.sql.gz
set -euo pipefail
cd "$(dirname "$0")"
set -a; [ -f .env ] && . ./.env; set +a
[ $# -eq 1 ] || { echo "Uso: $0 archivo.sql.gz"; exit 1; }
read -r -p "Esto REEMPLAZA la base de datos actual con $1. Escribe SI para continuar: " r
[ "$r" = "SI" ] || { echo "Cancelado."; exit 1; }
docker compose stop api web
docker compose exec -T db psql -U "${DB_USER:-traveloaxaca}" -d postgres -c "DROP DATABASE IF EXISTS traveloaxaca;" -c "CREATE DATABASE traveloaxaca OWNER ${DB_USER:-traveloaxaca};"
gunzip -c "$1" | docker compose exec -T db psql -U "${DB_USER:-traveloaxaca}" -d traveloaxaca
docker compose start api web
echo "Restaurado."
