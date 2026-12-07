#!/usr/bin/env bash
# Prepara un servidor Ubuntu nuevo: Docker + 2 GB de memoria de respaldo (swap). Correlo UNA vez con:  sudo bash servidor-inicial.sh
set -euo pipefail
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
if [ -n "${SUDO_USER:-}" ]; then usermod -aG docker "$SUDO_USER"; fi
if ! swapon --show | grep -q swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo "Listo. Cierra la sesion SSH y vuelve a entrar para usar docker sin sudo."
