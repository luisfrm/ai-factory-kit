# Scripts para el `package.json` de la RAÍZ del proyecto

Pega estas tres líneas dentro de `"scripts": { ... }` del `package.json` que está en la raíz del proyecto (no en los de `apps/` ni `packages/`).

```json
"test:e2e": "node .factory/bin/main-only.mjs && playwright test",
"db:migrate:local": "node .factory/bin/main-only.mjs && pnpm --filter api exec wrangler d1 migrations apply DB --local",
"test:all": "node .factory/bin/main-only.mjs && pnpm -r test",
```

Ajusta a tu proyecto:
- `api`: el nombre del paquete de la API en su `package.json` (campo `"name"`).
- `DB`: el nombre del binding de D1 en `apps/api/wrangler.jsonc`.
- Si ya tienes scripts que hacen lo mismo con otro nombre, no añadas estos: pon `node .factory/bin/main-only.mjs && ` al principio de los tuyos.

Si cambias los nombres, cámbialos también en `.factory/profile.md`, sección "Comprobaciones pesadas".

Qué hace `node .factory/bin/main-only.mjs`: si el comando se ejecuta dentro de un worktree (modo paralelo), falla y no deja seguir. En la carpeta normal del proyecto no hace nada.
