# Tellglass CDN

Static assets for https://tellglass.org — synced to Cloudflare R2 and served at https://cdn.tellglass.org/

## Layout

- `css/` — built Tailwind CSS (`app.css`)
- `js/` — site JS (`app.js`)
- `img/` — logo (`tellglass-logo.webp`), favicons (`favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`), `apple-touch-icon.png`, web-app icons (`android-chrome-192x192.png`, `android-chrome-512x512.png`)

## Workflow

1. Edit files here (or via `npm run build:css` in the website repo, which writes `css/app.css`)
2. Commit and push `main`
3. GitHub Action syncs to R2

App usage: `cdn_url('css/app.css')` etc. See `CDN.md` for the full blueprint.
