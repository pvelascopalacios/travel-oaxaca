#!/usr/bin/env bash
# Respaldo diario de la base de datos. Guarda 14 dias en ./respaldos y, si existe RESPALDOS_S3 (por ejemplo
# s3://mi-bucket-respaldos/andanza), tambien lo copia ahi (necesita aws cli configurado en el servidor).
# Programalo:  crontab -e   ->   0 3 * * * /home/ubuntu/travel-oaxaca/despliegue/respaldar.sh >> /home/ubuntu/respaldo.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"
set -a; [ -f .env ] && . ./.env; set +a
mkdir -p respaldos
archivo="respaldos/andanza-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db pg_dump -U "${DB_USER:-traveloaxaca}" -d traveloaxaca --no-owner | gzip > "$archivo"
# Un respaldo vacio o diminuto es señal de error.
if [ "$(stat -c%s "$archivo")" -lt 2000 ]; then echo "ERROR: respaldo sospechosamente pequeño: $archivo" >&2; exit 1; fi
find respaldos -name 'andanza-*.sql.gz' -mtime +14 -delete
if [ -n "${RESPALDOS_S3:-}" ]; then aws s3 cp "$archivo" "$RESPALDOS_S3/"; fi
echo "Respaldo listo: $archivo"
