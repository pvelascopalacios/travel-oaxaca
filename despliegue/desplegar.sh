#!/usr/bin/env bash
# Construye (UNA pieza a la vez, para no agotar la memoria del servidor) y levanta todo.
# Uso:  ./desplegar.sh            (primera vez o despues de un "git pull")
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || { echo "Falta .env: copia .env.example a .env y llenalo."; exit 1; }
docker compose build api
docker compose build web
docker compose build caddy
docker compose up -d
docker image prune -f >/dev/null
echo
docker compose ps
echo
echo "Listo. Revisa los registros con:  docker compose logs -f api"
