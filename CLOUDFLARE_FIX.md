# Cloudflare Workers Builds (portfolio-nicol)

Este repo se despliega con **Workers Builds** usando:

```bash
npm run build
npx wrangler deploy
```

## Configuración en el repo

- `wrangler.toml` define un Worker con `main = "worker/index.ts"` y assets estáticos en `./out` (export de Next.js).
- `worker/index.ts` enruta `/api/*` a los handlers de `functions/api/*` (Drive, contacto) y el resto lo sirve desde `ASSETS`.
- Build de Next: `output: 'export'` → carpeta `out`.

## Comandos locales

```bash
npm install
npm run build
npx wrangler deploy --dry-run   # valida el bundle sin publicar
npm run deploy                  # publica (necesita credenciales CF)
```

## Si el deploy falla con “Missing entry-point”

Significa que Cloudflare estaba tratando el proyecto como Pages (`pages_build_output_dir`) pero el comando de deploy es `wrangler deploy` (Workers). Con el `wrangler.toml` actual (Worker + `[assets]`) ese comando es el correcto.

No hace falta cambiar el dashboard a `wrangler pages deploy` mientras se mantenga esta configuración.
