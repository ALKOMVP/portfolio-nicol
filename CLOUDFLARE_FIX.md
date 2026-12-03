# Deploy de portfolio-nicol (Pages + dominio)

`nicolmena.com` está en **Cloudflare Pages**. El deploy correcto es:

```bash
npm run build
npx wrangler pages deploy out --project-name=portfolio-nicol
```

## Ajuste único en el dashboard (obligatorio)

Workers Builds hoy corre `npx wrangler deploy` (eso publica el Worker en workers.dev, no el dominio).

Cambialo así:

1. https://dash.cloudflare.com → **Workers & Pages** → **portfolio-nicol**
2. **Settings** → **Builds**
3. **Deploy command** → poné exactamente:

```text
npx wrangler pages deploy out --project-name=portfolio-nicol
```

4. Guardá
5. **Retry** del último build, o hacé un push a `main`

## Qué queda en el repo

- `functions/api/*` → APIs de Drive y contacto (Pages Functions)
- `out/` → sitio estático de Next (`output: 'export'`)
- `worker/` → opcional / no se usa en este camino Pages
