# Perfil del proyecto (AI Factory)

> Versionado. Única fuente de comandos y reglas del proyecto para los agentes de la fábrica.
> Rellena los `TODO`. Un comando que no existe se marca `no existe`, nunca se inventa.

## Repositorio
- repo: {{NAME}}
- github: TODO owner/{{NAME}}
- rama_base: {{BASE}}            # de aquí salen las features y aquí van las PRs
- rama_prod: {{PROD}}            # un push aquí despliega a producción: solo el dueño
- ramas_protegidas: main, master, develop
- dir_worktrees: ../{{NAME}}.worktrees   # relativo al checkout principal
- checkout_principal: ruta del repo en tu máquina (el orquestador la obtiene con `git rev-parse --show-toplevel`)
- max_devs_paralelo: 3

## Modos
- modo_por_defecto: directo      # directo = checkout principal, 1 tarea; paralelo = worktrees (solo si lo pide el dueño)

## Comandos ligeros (dev, en cualquier modo)
- instalar: pnpm install --frozen-lockfile
- lint: TODO
- typecheck: TODO
- tests_dirigidos: TODO   # p. ej. pnpm --filter <paquete> test -- <patrón>

## Comprobaciones pesadas (scripts con guardia: solo funcionan en el checkout principal)
# Cada script de package.json empieza por `node .factory/bin/main-only.mjs && ...`
- migraciones_aplicar_local: TODO   # p. ej. pnpm db:migrate:local
- suite_completa: TODO              # p. ej. pnpm test:all
- e2e: TODO                         # p. ej. pnpm test:e2e
- reposo: git switch {{BASE}}       # estado en que se deja el checkout principal
# Las ejecuta el dev en modo directo y el integrador en modo paralelo.

## Herramientas bloqueadas a mano para devs (ver opencode.jsonc del proyecto)
- TODO   # p. ej. playwright test, wrangler dev, wrangler d1 migrations apply

## Rutas de riesgo (revisión ciega doble, `risk:critical`)
- TODO   # p. ej. auth, aislamiento entre tenants, borrado de datos, pagos

## Recursos compartidos (serializar)
- migraciones: TODO ruta   # una tarea `schema` a la vez; las dependientes salen de su rama
- contrato: TODO ruta      # cambios de contrato antes que sus consumidores

## Documentación que mantiene quien implementa
- TODO   # p. ej. README de cada app, docs/env.md por secciones

## Notas del stack
- TODO
