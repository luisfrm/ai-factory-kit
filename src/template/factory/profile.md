# Perfil del proyecto (AI Factory)

> Versionado. Única fuente de comandos y reglas operativas del proyecto para los agentes.
> Generado por el kit con tus respuestas. Revisa cada `VERIFICAR` contra tu `package.json`:
> un comando que no existe se marca `no existe`, nunca se inventa.

## Repositorio
- repo: {{NAME}}
- github: VERIFICAR owner/{{NAME}}
- rama_base: {{BASE}}            # de aquí salen las features y aquí van las PRs
- rama_prod: {{PROD}}            # despliega a producción: solo el dueño
- ramas_protegidas: main, master, develop
- dir_worktrees: ../{{NAME}}.worktrees
- max_devs_paralelo: 3
- monorepo: {{MONOREPO}}

## Stack
{{STACK_NOTES}}

## Modos
- modo_por_defecto: directo      # directo = carpeta del proyecto, 1 tarea; paralelo = worktrees (solo si lo pide el dueño)

## Entrega
- confirmar_entrega: {{CONFIRMAR}}            # sí = el orquestador te pregunta antes de crear cada PR
- entrega_por_defecto: {{ENTREGA}}   # por-tarea = una PR por tarea, la crea su dev | una-pr = una sola PR desde una rama de entrega, la crea el orquestador | sin-pr = solo ramas revisadas
# Lo que pidas en cada petición manda sobre esto (--una-pr, --sin-pr, --base <rama>, --rama <nombre>).
# Si las tareas son de la misma épica, del mismo issue dividido o dependen entre sí, el orquestador pregunta antes de empezar.

<!-- >>> when:agy:si -->
## Antigravity (agentes con agy)
# El modelo de cada uno está en su archivo (.opencode/agents/dev-agy*.md, reviewer-agy.md); para cambiarlo:
# ai-factory-kit <ruta> --update --agy-model <m> --agy-pro-model <m|no> --agy-reviewer-model <m|no>
- agy_timeout: 90m              # tiempo máximo de cada ronda de agy
<!-- <<< when:agy:si -->

## Comandos ligeros (dev, en cualquier modo)
- instalar: {{INSTALL}}
- lint: {{RUN}} lint             # VERIFICAR
- typecheck: {{RUN}} typecheck   # VERIFICAR
- tests_dirigidos: {{TEST_TARGETED}}   # VERIFICAR

## Comprobaciones pesadas (scripts con guardia: solo funcionan en la carpeta principal)
# Cada script del package.json raíz empieza por `node .factory/bin/main-only.mjs && ...`
- suite_completa: {{RUN}} test:all   # CREAR: "node .factory/bin/main-only.mjs && <tu comando de tests completo>"
<!-- >>> when:e2e:playwright|e2e:cypress -->
- e2e: {{RUN}} test:e2e              # CREAR: "node .factory/bin/main-only.mjs && {{E2E_CMD}}"
<!-- <<< when:e2e:playwright|e2e:cypress -->
<!-- >>> when:db:d1 -->
- migraciones_aplicar_local: {{RUN}} db:migrate:local   # CREAR: "node .factory/bin/main-only.mjs && wrangler d1 migrations apply <BINDING> --local"
<!-- <<< when:db:d1 -->
<!-- >>> when:db:neon -->
- migraciones_aplicar_local: {{RUN}} db:migrate:local   # CREAR: aplica migraciones contra la base de DESARROLLO (rama de Neon de dev), nunca producción
<!-- <<< when:db:neon -->
- reposo: git switch {{BASE}}
# Las ejecuta el dev en modo directo y el integrador en modo paralelo o al unir ramas en una sola PR.

## Servicios locales (los enciendes tú; /auditar rellena esta sección)
# Programas de tu máquina que algunos tests necesitan encendidos (Docker, una base de datos instalada, un emulador...).
# El orquestador los comprueba con `node .factory/bin/services.mjs` antes de lanzar un dev, antes de verificar y antes de la PR.
# Por servicio (nombre en minúsculas, sin guiones bajos). Solo la primera línea es obligatoria:
# - service_docker: docker info          # comando que responde bien solo si está encendido · lo necesitan: <tests o comandos>
# - service_docker_start: <script>       # cómo encenderlo (puede ser distinto por sistema operativo: mejor un script del proyecto)
# - service_docker_agent_start: no       # yes = el orquestador lo enciende él cuando haga falta, sin preguntarte
# - service_docker_wait: 180             # segundos que espera a que responda después de encenderlo (por defecto 180)
# Los contenedores o datos de test que levanta un script del proyecto sobre un servicio ya encendido
# (p. ej. un "test:db:up") no son servicios: los puede ejecutar el dev.

## Rutas de riesgo (revisión ciega doble, `risk:critical`)
- TODO   # p. ej. auth, aislamiento entre clientes/tenants, borrado de datos, pagos

## Recursos compartidos (serializar)
<!-- >>> when:orm:drizzle -->
- migraciones: VERIFICAR carpeta de drizzle-kit   # una tarea `schema` a la vez; generar con `drizzle-kit generate` solo en esa tarea
<!-- <<< when:orm:drizzle -->
<!-- >>> when:orm:prisma -->
- migraciones: prisma/migrations   # una tarea `schema` a la vez; generar con `prisma migrate dev --create-only` solo en esa tarea
<!-- <<< when:orm:prisma -->
<!-- >>> when:orm:none -->
- migraciones: TODO ruta (o "no aplica")
<!-- <<< when:orm:none -->
- contrato: TODO ruta      # tipos/schemas compartidos: cambios de contrato antes que sus consumidores

## Documentación que mantiene quien implementa
- TODO   # p. ej. README de cada app, docs/env.md

## Notas
- TODO
