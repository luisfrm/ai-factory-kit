# AI Factory kit

Instala una **fábrica de agentes para opencode V2** dentro de cualquier proyecto: un PO que escribe issues, un orquestador que planifica y coordina, devs que implementan con TDD (uno a uno o en paralelo con worktrees), revisores ciegos, un integrador que verifica, entrega por PR, políticas de seguridad y memoria con Engram. Opcionalmente, devs y un revisor que trabajan con **Antigravity CLI (agy)**.

- Funciona igual en **Windows, Linux y macOS**.
- Es **por proyecto**: todo queda dentro del repositorio y viaja con él.
- Los agentes son **genéricos**: lo propio de cada proyecto va en su `AGENTS.md` y en `.factory/`.
- El instalador **solo copia archivos**: no ejecuta git, no hace commits ni cambia de rama. El commit lo haces tú.

---

## Índice

1. [Cómo trabaja la fábrica](#cómo-trabaja-la-fábrica)
2. [Agentes](#agentes)
3. [Comandos dentro de opencode](#comandos-dentro-de-opencode)
4. [Requisitos](#requisitos)
5. [Preparar el kit](#preparar-el-kit)
6. [Instalar en un proyecto](#instalar-en-un-proyecto)
7. [Qué deja en el proyecto](#qué-deja-en-el-proyecto)
8. [Después de instalar](#después-de-instalar)
9. [Conceptos](#conceptos)
10. [Agentes con agy (Antigravity CLI)](#agentes-con-agy-antigravity-cli)
11. [Actualizar un proyecto](#actualizar-un-proyecto)
12. [Otra PC o un equipo](#otra-pc-o-un-equipo)
13. [Problemas frecuentes](#problemas-frecuentes)
14. [El kit por dentro](#el-kit-por-dentro)

---

## Cómo trabaja la fábrica

```
idea ──► PO ──► issue ──► orquestador ──► dev ──► revisión ciega ──► verificación ──► PR ──► tú mergeas
                (plantilla,  (explore, reparto,  (TDD, en su rama;   (doble y de dos     (suite, e2e,    (la crea el
                 complejidad) modo y entrega)     directo o worktree) familias si es      migraciones     dev; vigila
                                                                      crítica)            locales)        el CI)
```

1. **Idea → issue.** `/story <idea>`: el PO la convierte en issues con la plantilla de la fábrica, criterios verificables y un nivel de complejidad.
2. **Plan.** `/feature <issues>`: el orquestador lee los issues, explora el código con `explore` (no lo lee él), calcula la complejidad con `.factory/reparto.md`, elige agente, modo (directo o en worktrees) y entrega, y te cuenta el plan. Si algo no está claro, pregunta y propone; no actúa sobre comentarios ni suposiciones.
3. **Implementación.** Cada tarea es una rama. El dev trabaja con TDD, solo con tests dirigidos, y actualiza la documentación que su cambio exige.
4. **Revisión.** Un revisor ciego, que no ve el informe del dev. En las tareas `risk:critical` son dos, sin ver el resultado del otro y, si tienes agy, de dos familias de modelos distintas. Las correcciones vuelven al mismo dev y las re-revisiones al mismo revisor.
5. **Verificación.** Suite completa, migraciones locales y e2e, siempre en la carpeta principal: la hace el dev en modo directo o el integrador en modo paralelo.
6. **Entrega.** El dev crea su PR cuando el orquestador se lo dice, deja un comentario de métricas y vigila el CI. También puedes pedir una sola PR para todo o ninguna.
7. **Tú mergeas** en GitHub. Ningún agente hace merges ni despliega.
8. **Limpieza.** Cuando la PR está mergeada, el orquestador guarda en Engram lo aprendido y borra el estado local de esa tarea.

---

## Agentes

| Agente | Tipo | Qué hace |
|---|---|---|
| `orchestrator` | primario (por defecto) | Habla contigo, planifica, delega, registra sesiones, decide la entrega. No programa ni ejecuta tests |
| `po` | primario o subagente | Convierte ideas en issues (requerimiento, bug, seguimiento, épica) con complejidad. No escribe código |
| `dev` | subagente | Una tarea, con TDD. Crea su PR cuando se le pide |
| `dev-pro` | subagente | Igual que `dev`, con un modelo más potente, para lo complejo |
| `reviewer` | subagente | Revisión ciega en solo lectura |
| `integrator` | subagente | Verifica ramas en la carpeta principal o las une en una rama de entrega |
| `dev-agy` | subagente (opcional) | Puente: la tarea la hace agy con su modelo |
| `dev-agy-pro` | subagente (opcional) | Igual, con un modelo de agy más potente |
| `reviewer-agy` | subagente (opcional) | Segundo revisor ciego con agy (otra familia de modelos) |

Además, el orquestador usa `explore` (viene con opencode) para investigar el código sin gastar su contexto.

---

## Comandos dentro de opencode

| Comando | Qué hace |
|---|---|
| `/story <idea>` | El PO crea los issues |
| `/feature <issues>` | Ciclo completo. Opciones: `--paralelo` (worktrees), `--dev` / `--pro` / `--agy` / `--agy-pro` (forzar agente), `--una-pr`, `--sin-pr`, `--base <rama>`, `--rama <rama de entrega>` |
| `/status` | Estado de las tareas y PRs, y lo que espera de ti; limpia lo ya mergeado |
| `/auditar` | Revisa el proyecto contra el estándar de la fábrica (scripts, AGENTS.md, `opencode.jsonc`, perfil, repo y, con agy, sus permisos) y propone ajustes |
| `/reparto` | Adapta `.factory/reparto.md` (señales de complejidad → agente) a tu proyecto |
| `/audit-agents-perform` | Qué agente y modelo trabaja mejor según complejidad, tipo y riesgo, y qué cambiar en el reparto |
| `/versus <agentes> <issue>` | La misma tarea a varios agentes, revisión ciega y comparación. Con `--sintetica <tipo>`, sobre una tarea inventada que no se entrega |

---

## Requisitos

Una vez por PC:

- **Node 18 o superior** y **pnpm**.
- **opencode V2**.
- **GitHub CLI** (`gh`), con `gh auth login` hecho. Lo usan el orquestador, el PO y los devs para issues y PRs.
- **Engram** (el de Gentleman-Programming): el binario `engram` en el PATH. Comprueba en una terminal nueva que `engram version` responde.
- **Solo si usas agy:** Antigravity CLI instalado, y `agy` abierto una vez en una terminal para iniciar sesión.

---

## Preparar el kit

Descarga o clona el kit en una carpeta fija, por ejemplo `C:\tools\ai-factory-kit`. Dentro debe quedar `package.json` y la carpeta `src/`.

Tienes dos formas de ejecutarlo, sin escribir `node` ni la ruta del kit:

**1. Comando global (recomendado).** Una vez por PC, en la carpeta del kit:

```bash
pnpm link --global
```

Desde entonces, en cualquier carpeta:

```bash
ai-factory-kit --help
```

El comando usa siempre el kit de esa carpeta: si la sustituyes por una versión nueva, ya usa la nueva sin volver a enlazar. Si pnpm dice que no tiene carpeta global, ejecuta `pnpm setup`, abre una terminal nueva y repite.

**2. Script, desde la carpeta del kit:**

```bash
pnpm factory --help
```

Todo lo que sigue funciona igual con `ai-factory-kit <ruta> …` o con `pnpm factory <ruta> …`. Una ruta relativa se toma desde la carpeta donde lanzas el comando. Si una ruta tiene espacios, ponla entre comillas.

---

## Instalar en un proyecto

```bash
ai-factory-kit <ruta-del-proyecto>
```

Ejemplo en Windows: `ai-factory-kit C:\Users\yo\Documents\PROJECTS\mi-proyecto`.

### Las preguntas

El instalador lee los `package.json` del proyecto (también los de `apps/`, `packages/` y `services/`) y las ramas de `.git`, y te propone lo que detecta entre corchetes. Enter acepta la propuesta. Para elegir varios: `1,2`. Al final enseña un resumen y pide confirmación; si dices que no, no copia nada.

| Pregunta | Opciones | Qué cambia |
|---|---|---|
| Frontend (varios) | Next.js 16, React Router v8, ninguno | Los devs no lanzan a mano su servidor de desarrollo |
| Backend (varios) | Hono, NestJS, Express, ninguno | Igual (`nest start`, `tsx watch`, `nodemon`…) |
| Base de datos (varios) | Cloudflare D1, Neon, ninguna | D1: nada de migraciones ni SQL a mano ni `--remote`. Neon: nadie borra ramas ni imprime credenciales con `neonctl`, y los devs no usan `psql` |
| ORM | Drizzle, Prisma, ninguno | Se pueden generar migraciones, no aplicarlas (`drizzle-kit push/migrate`, `prisma db push`, `prisma migrate dev` salvo `--create-only`) |
| Despliegue (varios) | Cloudflare, Vercel, Railway, Fly.io, Docker/VPS, ninguno | Ningún agente despliega, toca secretos de la plataforma ni lee sus archivos de secretos. Docker/VPS: además `ssh`, `scp`, `rsync`, `docker push` |
| Gestor de paquetes | pnpm, npm, yarn, bun | Los comandos del perfil |
| Tests e2e | Playwright, Cypress, ninguno | Los e2e solo con el script del perfil, que lleva la guardia |
| ¿Monorepo? | sí / no | Formato de los tests dirigidos (`pnpm --filter <paquete> test`) |
| Entrega por defecto | una PR por tarea, una sola PR, sin PR | `entrega_por_defecto` del perfil. Lo que pidas en cada encargo manda |
| ¿Confirmar antes de cada PR? | no / sí | Con sí, el orquestador te pregunta antes de crear cada PR |
| ¿Agentes con agy? | no / sí | Con sí, los modelos de `dev-agy`, `dev-agy-pro` y `reviewer-agy` (ver [Agentes con agy](#agentes-con-agy-antigravity-cli)) |
| Nombre | nombre de la carpeta | Proyecto en Engram y carpeta de worktrees (`<nombre>.worktrees`) |
| Modelo | vacío = el de opencode | Línea `model:` de los agentes |
| Rama de las PRs | `develop` si existe; si no, la de producción | A dónde van las PRs. Los devs pueden abrir PRs contra ella aunque se llame `main` o `master` |
| Rama de producción | la rama por defecto del remoto (`main`/`master`) | Rama protegida: ningún agente abre PRs contra ella si no es la base |

Si hay agentes antiguos en `.opencode/agents/` que no son de la fábrica, te pregunta si los mueve a `.opencode/_legacy-agents/`.

### Sin preguntas (por opciones)

```bash
ai-factory-kit <ruta> --yes --frontend react-router --backend hono --db d1 --orm drizzle --deploy cloudflare --pm pnpm --e2e playwright --monorepo yes --model opencode-go/deepseek-v4.1-flash#high
```

Con `--yes`, lo que no indiques se toma de lo detectado. Si pasas solo algunas opciones sin `--yes`, esas no se preguntan.

| Opción | Valores |
|---|---|
| `--frontend` | `next`, `react-router`, `none` (varios separados por comas) |
| `--backend` | `hono`, `nest`, `express`, `none` |
| `--db` | `d1`, `neon`, `none` |
| `--orm` | `drizzle`, `prisma`, `none` |
| `--deploy` | `cloudflare`, `vercel`, `railway`, `fly`, `docker`, `none` |
| `--pm` | `pnpm`, `npm`, `yarn`, `bun` |
| `--e2e` | `playwright`, `cypress`, `none` |
| `--monorepo` | `yes`, `no` |
| `--entrega` | `por-tarea`, `una-pr`, `sin-pr` |
| `--confirmar` | `si`, `no` |
| `--agy` | `si`, `no` |
| `--agy-model` | modelo de `dev-agy` (por defecto `gemini-helium-high`) |
| `--agy-pro-model` | modelo de `dev-agy-pro`, o `no` (por defecto `gemini-pro-orchestrator-neon`) |
| `--agy-reviewer-model` | modelo de `reviewer-agy`, o `no` (por defecto `gemini-helium-high`) |
| `--sin-config-agy` | no toca la configuración global de agy |
| `--model`, `--name`, `--base`, `--prod` | texto |
| `--stack cloudflare` | atajo: despliegue Cloudflare y base de datos D1 |
| `--move-legacy` | mueve los agentes antiguos sin preguntar |
| `--yes` | no pregunta nada |
| `--update` | actualiza una instalación existente |

---

## Qué deja en el proyecto

```
<proyecto>/
├─ opencode.jsonc              agente por defecto, worktrees, Engram, políticas          (tuyo)
├─ AGENTS.md                   añade al final el bloque de la fábrica; lo tuyo no se toca
├─ .gitignore                  añade .factory/state/ y .engram/engram.db
├─ .opencode/
│  ├─ agents/                  los agentes de la fábrica                                   (kit)
│  ├─ commands/                /story, /feature, /status, /auditar, /reparto, /versus, /audit-agents-perform   (kit)
│  └─ skills/
│     ├─ ai-factory/           proceso, plantillas y reglas                                 (kit)
│     └─ factory-versus/       comparar agentes e informe de rendimiento (solo con sus comandos)   (kit)
├─ .factory/
│  ├─ README.md, DRILL.md      documentación del proyecto y simulacro                       (kit)
│  ├─ bin/                     main-only (guardia), clean-task, metricas, servicios (+ agy-dev)   (kit)
│  ├─ kit.json                 versión y respuestas de la instalación                       (kit)
│  ├─ agy-permisos.json        reglas de agy (solo con agy; referencia)                     (kit)
│  ├─ profile.md               ramas, comandos, rutas de riesgo, recursos compartidos       (tuyo)
│  ├─ reparto.md               complejidad → agente                                         (tuyo)
│  └─ state/                   estado local de las tareas vivas (no va a git)               (tuyo)
└─ .engram/config.json         nombre del proyecto en Engram                                (tuyo)
```

- **(kit):** `--update` lo reemplaza.
- **(tuyo):** el instalador no lo sobrescribe nunca. Si ya existe y es distinto, deja la versión nueva al lado como `<archivo>.factory` para que compares.

Al instalar o actualizar, cada línea lleva un símbolo:

| Símbolo | Significa |
|---|---|
| `+` | Creado |
| `~` | Actualizado |
| `=` | Ya estaba igual |
| `-` | Quitado (ya no se usa, o desactivaste un agente) |
| `>` | Movido (agentes antiguos) |
| `!` | Revisa: archivo distinto, agentes antiguos, rama que no existe… |

---

## Después de instalar

1. **`.factory/profile.md`:** rellena los `TODO` y `VERIFICAR` con los comandos reales de tu `package.json`, las rutas de riesgo, los recursos compartidos (puertos, bases de datos de test, carpetas de migraciones) y los servicios locales que necesitan los tests (Docker…). `/auditar` te propone todo esto.
2. **`AGENTS.md`:** encima del bloque de la fábrica van las reglas de tu proyecto. En un monorepo, pon un `AGENTS.md` por app o paquete con lo suyo: opencode lo carga solo cuando un agente lee un archivo de esa carpeta. La raíz, corta: índice e invariantes.
3. **Scripts con guardia** en el `package.json` de la raíz (ver [contrato de scripts](#contrato-de-scripts)), y sus nombres en el perfil.
4. **Abre opencode** en la raíz del proyecto y ejecuta:
   - `/reparto`, para adaptar las señales de complejidad a tu repo;
   - `/auditar`, para que el orquestador te proponga los ajustes que falten.
5. **Simulacro:** `.factory/DRILL.md`, para comprobar permisos y flujo.
6. **Recomendado en GitHub:** un ruleset sobre la rama de producción y `develop` (Restrict deletions, Block force pushes, Require a pull request before merging, sin bypass). Es la barrera final aunque falle todo lo demás.

---

## Conceptos

### Modos: directo y paralelo
- **Directo (por defecto):** el dev trabaja en la carpeta principal del proyecto, en la rama de su tarea, una tarea a la vez. Ejecuta él mismo las comprobaciones pesadas.
- **Paralelo (`/feature --paralelo`):** cada tarea en su worktree, en `<proyecto>.worktrees/` (fuera del proyecto, para que el IDE, vitest o eslint no lo vean como código). Las comprobaciones pesadas las hace el integrador en la carpeta principal, porque los worktrees comparten puertos y bases de datos. Cada worktree tiene su propio `node_modules` y desaparece al limpiar la tarea.

### Entrega
- **Por tarea (por defecto):** cada dev crea su PR cuando el orquestador se lo dice, deja el comentario de métricas y vigila el CI (arregla sus propios fallos, máximo 2 intentos).
- **Una sola PR (`--una-pr`):** el integrador une las ramas en una rama de entrega y el orquestador crea la PR.
- **Sin PR (`--sin-pr`):** te entrega las ramas revisadas.
- Cada PR lleva una sección "Cómo revertir". Con `confirmar_entrega: sí` en el perfil, el orquestador te pregunta antes de cada PR.

### Reparto y complejidad (`.factory/reparto.md`)
Un archivo del proyecto con señales de complejidad y su peso (ruta de riesgo, esquema o datos, contrato compartido, varias áreas, tamaño, número de criterios), niveles (baja, media, alta) y qué agente toca en cada uno, más reglas fijas.
- El PO pone en cada issue una línea `**Complejidad:**` y la etiqueta `complejidad:<nivel>`.
- El orquestador lo recalcula al planificar con el mapa de `explore`, corrige la etiqueta si hace falta y dice por qué eligió cada agente: `#21 → dev-pro (media: esquema + 2 áreas)`.
- Tú siempre mandas: `--dev`, `--pro`, `--agy`, `--agy-pro`.
- `/reparto` lo adapta a tu repo, y después a los datos de `/audit-agents-perform`. El motivo de cada cambio va junto a su regla.

### Métricas y comparaciones
- Al lanzar cada subagente, el orquestador anota su **modelo exacto**. Quien crea la PR deja un comentario de métricas: agente, modelo, revisor, rondas, hallazgos, duración. Queda en GitHub, aunque después cambies los modelos.
- `/audit-agents-perform` cuenta esos comentarios y lo que sale de GitHub (CI, merge, reverts, bugs posteriores) y compara dentro del mismo nivel de complejidad. Avisa cuando hay pocos datos.
- `/versus` encarga la misma tarea a varios agentes, cada uno en su worktree, con revisión ciega y una comparación A/B anónima. Los resultados quedan en el issue "Comparaciones de agentes".
- Las dos cosas usan la skill `factory-versus`, que no se carga en el flujo normal y no gasta contexto.

### Quién ejecuta qué

| | dev / dev-pro | integrator | reviewer | orchestrator | dev-agy(-pro) | po |
|---|---|---|---|---|---|---|
| Instalar, lint, typecheck, tests dirigidos | sí | sí | sí | no | no (lo hace agy) | no |
| Suite, migraciones locales, e2e | solo en directo | sí | no | no | no (agy; si no, el integrador) | no |
| Editar y commitear | su tarea | no | no | no | no (agy) | no |
| Push y PR | su rama, cuando se le pide | solo la rama de entrega | no | PR de `una-pr` | con su script | no |
| Issues y etiquetas | leer | no | leer | sí | leer | sí |
| Arrancar servicios de la máquina (Docker Desktop…) | nunca | nunca | nunca | solo si el perfil lo permite | nunca | nunca |
| Servidores de desarrollo, despliegues, `--remote`, merges | nunca | nunca | nunca | nunca | nunca | nunca |

### Contrato de scripts
Nombres comunes en el `package.json` de la raíz de todos tus proyectos, para que agentes, perfil y políticas hablen el mismo idioma. "Guardia" es empezar el script por `node .factory/bin/main-only.mjs && `: falla dentro de un worktree y pasa en una copia normal del repo (también en el CI).

| Script | Qué hace | Quién | Guardia |
|---|---|---|---|
| `pnpm --filter <paquete> test` | tests dirigidos | dev, mientras trabaja | no |
| `test` | suite completa | CI | no |
| `test:all` | suite completa para los agentes | dev en directo, integrador | sí |
| `test:e2e` | e2e | dev en directo, integrador, CI | sí |
| `db:generate` | genera la migración | dev | no |
| `db:migrate:local` | migra la base de datos local | dev en directo, integrador | sí |
| `db:migrate`, `db:push`, `db:seed*` | base compartida, prototipo, datos | solo CI o tú | bloquéalos con políticas |

`/auditar` revisa si tu proyecto lo cumple y te propone el texto exacto.

### Seguridad
- **Permisos por agente** en el frontmatter de cada uno (lo que puede ejecutar, leer y editar).
- **Políticas** en `opencode.jsonc`, para todos, también para ti dentro de opencode: nada de merges, push a ramas protegidas ni force push, secretos (`.env*`, `.dev.vars`, claves), despliegues ni `--remote`.
- **Guardia** en los scripts pesados.
- **Reglas de GitHub** como barrera final.
- Un agente al que se le deniega algo no busca otra vía: lo dice en su informe.

### Servicios locales
Algunos tests necesitan algo arrancado en tu máquina: Docker, una base de datos instalada, un emulador. Se declaran en la sección "Servicios locales" del perfil, que rellena `/auditar`:
```
- service_docker: docker info   # lo necesitan: tests de integración de api-worker
```
- Los arrancas tú. Ningún agente arranca, para ni reinicia servicios o aplicaciones de la máquina (también bloqueado por permisos, para agy incluido).
- El orquestador los comprueba con `node .factory/bin/services.mjs` antes de lanzar, verificar y entregar. Si uno no responde, no bloquea la tarea: te avisa, el dev no ejecuta lo que lo necesita y la PR lo pone en "No probado". Si lo arrancas antes de la verificación, se ejecuta lo que faltó.
- Los scripts del proyecto que levantan contenedores de test sobre un servicio ya arrancado (p. ej. `pnpm --filter api test:db:up`) sí los ejecuta el dev.
- Opcional, servicio a servicio: `service_<nombre>_start: <script del proyecto>` y `service_<nombre>_agent_start: yes` dejan que el orquestador lo arranque con `services.mjs --start <nombre>`. Por defecto, no.

### Memoria: Engram
Engram guarda conocimiento que sirve para el futuro (la causa de un bug, una trampa del proyecto, una convención, decisiones tuyas), no el estado de las tareas. Las decisiones explícitas también quedan como comentario en el issue.

### Estado local y limpieza
`.factory/state/` (fuera de git) solo guarda lo de las tareas vivas: encargos, informes, revisiones, la tabla de sesiones y los borradores del PO. Cuando la PR de una tarea está mergeada, el orquestador lo comprueba (al arrancar y en `/status`) y ejecuta `node .factory/bin/clean-task.mjs <tarea>`, que borra sus archivos, su worktree y sus filas. Para ver lo que sobra: `node .factory/bin/clean-task.mjs --list`.

---

## Agentes con agy (Antigravity CLI)

Con `--agy si` se instalan tres agentes con sus modelos por defecto. Las otras opciones solo hacen falta para cambiar un modelo o quitar un agente (con `no`):

| Agente | Modelo por defecto | Opción |
|---|---|---|
| `dev-agy` | `gemini-helium-high` | `--agy-model` |
| `dev-agy-pro` | `gemini-pro-orchestrator-neon` | `--agy-pro-model` |
| `reviewer-agy` | `gemini-helium-high` | `--agy-reviewer-model` |

Lista de modelos disponibles: `agy models`.

**Cómo funcionan.** Son puentes: un subagente de opencode con un modelo barato que no programa. Ejecuta `.factory/bin/agy-dev.mjs`, que lanza agy sin interfaz en la carpeta de la tarea (la principal o su worktree), espera a que termine en una sola llamada y devuelve su informe. Las correcciones siguen la misma conversación de agy. El push y la PR los hace el script, nunca agy, y se niega con ramas protegidas, PRs contra producción, `--force` o cambios de agy sin commitear. Los cambios tuyos que ya estaban sin commitear antes de que agy empezara no cuentan.

**`reviewer-agy`.** En las tareas `risk:critical`, la revisión `-a` es de `reviewer` y la `-b` de `reviewer-agy`: dos familias de modelos, que no comparten puntos ciegos. agy revisa en solo lectura. Como sus permisos son globales (los devs con agy necesitan escribir), el script compara commit y archivos antes y después: si agy tocó algo, la revisión no cuenta (`NO VÁLIDA`).

**Configuración de agy (automática).** agy no obedece los permisos de opencode y solo lee permisos y confianza de su configuración global; un repositorio no puede declararse de confianza a sí mismo. Por eso el instalador, en la instalación y en cada `--update`, añade a `~/.gemini/antigravity-cli/settings.json` (en Windows `C:\Users\<tú>\.gemini\antigravity-cli\settings.json`):
- `trustedWorkspaces`: la carpeta del proyecto y `<proyecto>.worktrees`. Sin esto, en un worktree agy no puede ni leer el encargo;
- las reglas `deny` y `allow` de `.factory/agy-permisos.json`: no `git push`, no `gh`, no despliegues, no secretos, no servidores de desarrollo. Sí: git local, instalar, tests dirigidos y los scripts del contrato de tu gestor de paquetes (`lint`, `typecheck`, `test:all`, `test:e2e` y, si hay base de datos, `db:generate` y `db:migrate:local`). `db:migrate`, `db:push` y `db:seed*`, nunca.

Solo añade, nunca quita lo tuyo, y antes de cambiar el archivo deja una copia en `settings.json.ai-factory.bak`. Con `--sin-config-agy` no lo toca. Para comprobarla en cualquier momento: `node .factory/bin/agy-dev.mjs permisos`, en la carpeta del proyecto (también lo hace `/auditar`). El tiempo máximo de cada ronda está en el perfil (`agy_timeout`, 90 minutos por defecto).

**Sistemas operativos.** En Windows lanza agy con PowerShell en una consola oculta, para que sus comandos no abran ventanas; en Linux y macOS, como proceso independiente. Si la espera se corta (por ejemplo, cierras opencode), agy sigue trabajando y el puente recoge el resultado después sin relanzarlo.

**Comprobar que agy funciona en un worktree:**

```powershell
cd <proyecto>.worktrees\<tarea>
agy -p "Lee AGENTS.md y responde solo con su primera línea" --output-format json > prueba.json
Get-Content prueba.json
Remove-Item prueba.json
```

Si responde sin `denied_actions`, está bien configurado.

---

## Actualizar un proyecto

Sustituye la carpeta del kit por la versión nueva (con el comando global no hace falta volver a enlazar) y ejecuta:

```bash
ai-factory-kit <ruta-del-proyecto> --update
```

- Reutiliza las respuestas guardadas en `.factory/kit.json` y conserva el `model:` de cada agente.
- Solo te pregunta lo que esa versión añade y aún no tiene respuesta. Con `--yes`, o pasando la opción en el comando, no pregunta nada.
- Para cambiar algo, añade la opción: `--update --model otro/modelo`, `--update --agy si`, `--update --base main --prod main`.
- Si `kit.json` nombra una rama que no existe en el repo, te avisa con la opción exacta para corregirlo.
- Crea los archivos tuyos nuevos que falten (como `reparto.md`) sin tocar los que ya tienes, y quita los archivos del kit que ya no se usan.
- No regenera tu `opencode.jsonc`: si cambias el despliegue o la base de datos, compáralo con `src/template/opencode.jsonc`.

En un proyecto donde copiaste la fábrica a mano (sin `kit.json`), ejecuta una vez la instalación normal, no `--update`.

Para cambiar de versión del kit, cambia `"version"` en `package.json`. Los cambios de cada versión están en [`src/CHANGELOG.md`](src/CHANGELOG.md).

---

## Otra PC o un equipo

La fábrica está en el repositorio: quien lo clona ya la tiene. En cada PC hace falta:
1. Los [requisitos](#requisitos), con `gh auth login`.
2. `pnpm install` en el proyecto.
3. Sus propios secretos (`.dev.vars`, `.env`), que nunca van a git.
4. Si usa agy: ejecutar una vez `ai-factory-kit <ruta> --update` para configurar agy en esa PC (las rutas son de cada PC).

`.factory/state/` no va a git: cada PC tiene el suyo y el orquestador lo crea la primera vez.

**Memoria de Engram entre PCs (opcional):** en la de origen, `engram sync` crea archivos en `.engram/chunks/`; revísalos (que no haya secretos) y súbelos a git. En la nueva, `engram sync --import`.

---

## Problemas frecuentes

| Qué ves | Por qué | Qué hacer |
|---|---|---|
| `Permission denied: shell` al orquestador o al revisor con `pnpm test:all` | No es su trabajo: lo hacen el dev en directo o el integrador | Nada; el orquestador se lo pide a quien toca. Si insiste, actualiza el kit |
| `Permission denied` con `cmd ; echo ; cat …` | opencode comprueba cada parte de un comando compuesto | El agente debe usar un comando por llamada y `read` para leer archivos |
| `dev-agy` vuelve BLOCKED con `read_file … auto-denied` | La carpeta no es de confianza para agy (típico en worktrees) | `ai-factory-kit <ruta> --update` (añade `trustedWorkspaces`) y repite la prueba de agy |
| agy no puede ejecutar `test:all`, `test:e2e` o `db:generate` (`denied_actions`) | Faltan en la lista `allow` de agy (antes de 0.6.1) o el script no usa el nombre del contrato | `node .factory/bin/agy-dev.mjs permisos` dice qué falta y cómo arreglarlo. Normalmente: `ai-factory-kit <ruta> --update`; si el script se llama distinto, crea el alias del contrato (`/auditar` te lo propone) y repite |
| Un dev o agy intenta arrancar Docker (y agy acaba denegado) | Versión anterior, o el encargo o el AGENTS.md le dicen que lo arranque | Actualiza a 0.6.2; declara el servicio en el perfil (`/auditar`) y quita del AGENTS.md cualquier "arranca Docker si hace falta" |
| agy termina con `status: SUCCESS` pero sin hacer nada | Le denegaron una acción | Desde 0.6.2 el puente lo marca como `FALLO`, dice qué comando era y cómo arreglarlo |
| Se abren ventanas de PowerShell con agy | Versión antigua del puente | Actualiza el kit |
| `--update` no instala los agentes de agy | `kit.json` tiene `"agy": "no"` | `ai-factory-kit <ruta> --update --agy si` |
| Los devs no pueden abrir PRs contra `main` | `kit.json` tiene otra rama base | `--update --base main --prod main` |
| Archivos de `.factory/state` aparecen para commitear | Se commitearon antes de existir la regla del `.gitignore` | `git rm -r --cached .factory/state` y commit, una vez |
| Worktrees dentro del proyecto | Versión antigua | Actualiza; borra los antiguos y ejecuta `git worktree prune` |
| Un worktree no se borra en Windows | Archivos en uso (editor, terminal, servidor) | Cierra lo que use esa carpeta y repite `clean-task` |
| `ai-factory-kit` no se reconoce | Falta enlazar el comando o la carpeta global de pnpm | En la carpeta del kit, `pnpm link --global` (antes `pnpm setup` si lo pide) y terminal nueva |

---

## El kit por dentro

```
ai-factory-kit/
├─ README.md       este documento
├─ package.json    versión del kit, comando `ai-factory-kit` y script `factory`
└─ src/
   ├─ install.mjs  instalar / actualizar
   ├─ CHANGELOG.md
   └─ template/    lo que se copia al proyecto
      ├─ opencode/          agentes, comandos y skills
      ├─ factory/           README, DRILL, scripts (bin/), plantillas de profile, reparto y state
      ├─ opencode.jsonc     plantilla con marcadores y bloques por stack
      ├─ agents-block.md    bloque de la fábrica para AGENTS.md
      └─ gitignore.txt
```

**Marcadores en las plantillas:**
- `{{NAME}}`, `{{MODEL}}`, `{{BASE}}`, `{{PROD}}`, `{{INSTALL}}`, `{{RUN}}`, `{{TEST_TARGETED}}`, `{{E2E_CMD}}`, `{{MONOREPO}}`, `{{STACK_NOTES}}`, `{{ENTREGA}}`, `{{CONFIRMAR}}`, `{{AGY_*}}`: se sustituyen con tus respuestas.
- `>>> when:<etiqueta>` … `<<< when:<etiqueta>`: líneas que solo se conservan si la etiqueta está activa. También dentro de una misma línea: `<!-- >>> when:x -->texto<!-- <<< when:x -->`.
- Etiquetas: `fe:next`, `fe:react-router`, `be:hono`, `be:nest`, `be:express`, `db:d1`, `db:neon`, `orm:drizzle`, `orm:prisma`, `deploy:cloudflare`, `deploy:vercel`, `deploy:railway`, `deploy:fly`, `deploy:docker`, `e2e:playwright`, `e2e:cypress`, `pm:pnpm`…, `monorepo:yes`, `agy:si`, `agypro:si`, `agyrev:si`. Varias con `|` significan "cualquiera de ellas": `when:deploy:cloudflare|db:d1`.

**Añadir una opción nueva** (por ejemplo, base de datos `supabase`): añádela a `CHOICES` en `src/install.mjs`, marca sus reglas en las plantillas con `when:db:supabase` y, si quieres que se detecte sola, añade su paquete en `detect()`.

Guarda el kit en su propio repositorio: es la fuente de la fábrica para todos tus proyectos.
