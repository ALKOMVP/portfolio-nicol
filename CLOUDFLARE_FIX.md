# Cloudflare Workers Builds (portfolio-nicol)

Deploy de producción: `npm run build` → `npx wrangler deploy`.

## Estado actual

- Worker + assets en `wrangler.toml` (`main = worker/index.ts`, `[assets] directory = ./out`).
- Build de `main` OK; sitio nuevo en `https://portfolio-nicol.alkomvp.workers.dev`.
- `nicolmena.com` sigue apuntando al proyecto **Pages** viejo (sin Sobre mí / Experiencia desde Docs).

## Cortar el dominio a Workers (dashboard)

1. En **Workers & Pages** → proyecto Pages que tiene `nicolmena.com` → **Custom domains** → quitar `nicolmena.com` y `www` si aplica.
2. En DNS de la zona, borrar el CNAME de Pages si quedó.
3. Abrir el Worker **portfolio-nicol** → **Settings** → **Domains & Routes** → **Add** → **Custom Domain** → `nicolmena.com` (y `www` si lo usás).
4. Antes del cutover, copiar al Worker las mismas variables/secrets de Pages:
   - `GOOGLE_API_KEY`
   - `GOOGLE_DRIVE_PHOTOS_FOLDER_ID`
   - `GOOGLE_DRIVE_FOLDER_ID`
   - `GOOGLE_DRIVE_HOME_FOLDER_ID` (si aplica)
   - `FORMSPREE_URL`
5. Verificar:
   - `https://nicolmena.com/api/drive/about` → JSON
   - `https://nicolmena.com/api/drive/experience` → JSON
   - Fotos / videos / contacto como antes

## Local

```bash
npm install
npm run build
npx wrangler deploy --dry-run
```

No hace falta `wrangler pages deploy` con esta config.
