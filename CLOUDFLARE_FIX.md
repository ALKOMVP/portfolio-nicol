# Deploy portfolio-nicol

Workers Builds usa:

```bash
npm run build
npx wrangler deploy
```

El Worker sirve `out/` y `/api/*`. En `wrangler.toml` hay rutas a `nicolmena.com/*` para que el dominio use este Worker.

## Variables en el Worker (Settings → Variables)

Copiá desde Pages si faltan:

- `GOOGLE_API_KEY` (necesaria para fotos/videos)
- `FORMSPREE_URL` (contacto)

Las carpetas de fotos/videos tienen default en código si no hay variable.
