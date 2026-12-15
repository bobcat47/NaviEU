# NaviEU Web (PWA)

Privacy-first offline navigation PWA — React 19 + Vite + Tailwind + Leaflet/MapLibre + Dexie.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build -> dist/
```

## Structure

- `src/pages` — landing pages + map app
- `src/components/map` — map UI (picker, routing, transit, POI, 3D terrain, NaviBot)
- `src/og` — governed AI layer (OGAC-style gateway: policy, PII floor, signed audit)
- `src/lib` — Dexie DB, transit APIs, trail engine

## Notes

- `public/hero-map-bg.jpg` and `public/route-demo.png` are used by the landing page.
  The Dockerfile fetches them from the live deployment on first build if they're
  not committed yet — commit them from your local checkout for a self-contained repo.
- Committing `package-lock.json` is recommended (the Dockerfile uses `npm ci` when it's present).
- Deployment: see the root `Dockerfile` and `.github/workflows/deploy-railway.yml`.
