# =========================================================
# NaviEU web (PWA) — all-in-one image for Railway
# Stage 1 builds ./web with Vite, Stage 2 serves dist with nginx.
# =========================================================

# ---- Stage 1: build ----
FROM node:20-alpine AS build
WORKDIR /app/web

COPY web/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY web/ .

# Landing-page images: used straight from the repo when committed; on the
# very first build (before they're in git) fetched from the live deployment.
RUN for f in hero-map-bg.jpg route-demo.png; do \
      [ -f "public/$f" ] || wget -q "https://gxybaghyui6v2.kimi.page/$f" -O "public/$f" || true; \
    done

RUN npm run build

# ---- Stage 2: serve ----
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=4s --start-period=10s \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
