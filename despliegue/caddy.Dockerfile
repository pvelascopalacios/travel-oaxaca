# Caddy + portal y panel ya compilados. Contexto de construccion: la raiz del repositorio.
FROM node:22-slim AS portal
WORKDIR /app
COPY portal/package.json portal/package-lock.json ./
RUN npm ci
COPY portal/ .
RUN npm run build

FROM node:22-slim AS panel
WORKDIR /app
COPY panel/package.json panel/package-lock.json ./
RUN npm ci
COPY panel/ .
RUN npm run build

FROM caddy:2
ARG SITIO_URL
ARG CONTACTO_PLANES=""
COPY --from=portal /app/dist/travel-oaxaca-portal/browser /srv/portal
COPY --from=panel /app/dist/travel-oaxaca-panel/browser /srv/panel
# config.json: direccion del sitio publico (y contacto para planes). Se escribe aqui, sin recompilar el portal.
RUN printf '{"sitioUrl":"%s","contactoPlanes":"%s"}\n' "$SITIO_URL" "$CONTACTO_PLANES" > /srv/portal/config.json \
 && printf '{"sitioUrl":"%s"}\n' "$SITIO_URL" > /srv/panel/config.json
COPY despliegue/Caddyfile /etc/caddy/Caddyfile
