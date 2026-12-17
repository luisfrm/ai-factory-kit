# AI Factory kit

Instala una fábrica de agentes para opencode V2 dentro de cualquier proyecto: un PO, un orquestador, devs (directo o en paralelo con worktrees), un revisor, un integrador, políticas de seguridad y memoria con Engram.

Un solo script, `install.mjs`, igual para Windows, Linux y macOS. Te pregunta el stack del proyecto y adapta las reglas a lo que uses. Solo copia archivos al proyecto: no ejecuta git, no hace commits ni cambia de rama. El commit lo haces tú cuando quieras.

---

## Requisitos (una vez por PC)

- **Node** (el mismo que usa tu proyecto).
- **opencode V2**.
- **GitHub CLI** (`gh`) autenticado. Lo usan el orquestador y el PO para issues y PRs.
- **Engram**: el binario `engram` en el PATH. Comprueba en una terminal nueva que `engram version` responde.

---

## Instalar en un proyecto

Desde cualquier terminal (PowerShell, CMD, Git Bash o Linux), con tus rutas:

```bash
node <ruta-del-kit>/install.mjs <ruta-del-proyecto>
```

Ejemplo en Windows:

```powershell
node C:\tools\ai-factory-kit\install.mjs C:\proyectos\mi-proyecto
```

Si una ruta tiene espacios, ponla entre comillas.

### Las preguntas

El script lee los `package.json` del proyecto (también los de `apps/`, `packages/` y `services/`) y te propone lo que detecta entre corchetes. Enter acepta la propuesta. Para elegir varios: `1,2`.

| Pregunta | Opciones | Qué cambia |
|---|---|---|
| Frontend (varios) | Next.js 16, React Router v8, ninguno | Prohíbe a los devs lanzar a mano su servidor de desarrollo (`next dev`, `react-router dev`) |
| Backend (varios) | Hono, NestJS, Express, ninguno | Igual (`nest start`, `tsx watch`, `nodemon`) |
| Base de datos (varios) | Cloudflare D1, Neon, ninguna | D1: los devs no aplican migraciones ni ejecutan SQL a mano, y nadie usa `--remote`. Neon: nadie borra ramas ni proyectos ni imprime credenciales con `neonctl`, y los devs no usan `psql` |
| ORM / migraciones | Drizzle, Prisma, ninguno | Los devs pueden generar migraciones, pero no aplicarlas (`drizzle-kit push/migrate`, `prisma db push`, `prisma migrate dev` salvo `--create-only`). Nadie hace `prisma migrate deploy` |
| Despliegue (varios) | Cloudflare, Vercel, Railway, Fly.io, Docker/VPS, ninguno | Prohíbe a todos los agentes desplegar, tocar secretos o variables de la plataforma, y leer sus archivos locales de secretos (`.dev.vars`, `.vercel/`). Docker/VPS: además `ssh`, `scp`, `rsync` y `docker push` |
| Gestor de paquetes | pnpm, npm, yarn, bun (detecta el lockfile) | Los comandos que aparecen en `.factory/profile.md` |
| Tests e2e | Playwright, Cypress, ninguno | Los devs no lanzan los e2e a mano: solo con el script del perfil, que lleva la guardia |
| ¿Monorepo? | sí / no | Formato del comando de tests dirigidos en el perfil |
| Entrega por defecto | Una PR por tarea, una sola PR para todo, sin PR | `entrega_por_defecto` en el perfil. Lo que pidas en cada petición manda sobre esto |
| ¿Confirmar antes de cada PR? | No / Sí | `confirmar_entrega` en el perfil. Con Sí, el orquestador te pregunta antes de crear cada PR |
| ¿Añadir dev-agy? | No / Sí | Instala `dev-agy`, el puente `.factory/bin/agy-dev.mjs` y los permisos recomendados de agy. Con Sí, pregunta también el modelo de agy (`agy models`) |
| Nombre | (nombre de la carpeta) | Proyecto en Engram y carpeta de worktrees |
| Modelo | (vacío = el de opencode) | Línea `model:` de los 6 agentes |
| Rama de PRs / de producción | `develop` / `main` | Perfil y reglas del orquestador |

Si hay agentes antiguos en `.opencode/`, te pregunta si los mueve a `.opencode/_legacy-agents/`. Al final enseña un resumen y pide confirmación. Si dices que no, no copia nada.

### Sin preguntas (por opciones)

```bash
node install.mjs <ruta> --yes --frontend react-router --backend hono --db d1 --orm drizzle --deploy cloudflare --pm pnpm --e2e playwright --monorepo yes --model opencode-go/deepseek-v4.1-flash#high --move-legacy
```

Con `--yes`, lo que no indiques se toma de lo detectado. También puedes pasar solo algunas opciones sin `--yes`: esas no se preguntan.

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
| `--agy-model` | un modelo de `agy models` (por defecto `gemini-pro-orchestrator-neon`) |
| `--model`, `--name`, `--base`, `--prod` | texto |
| `--move-legacy` | mueve agentes antiguos sin preguntar |
| `--yes` | no pregunta nada |
| `--update` | actualiza una instalación existente (solo pregunta lo nuevo del kit) |

### Qué deja en el proyecto

```
<proyecto>/
├─ opencode.jsonc              agente por defecto, worktrees, Engram, políticas        (tuyo)
├─ AGENTS.md                   añade al final el bloque de la fábrica; lo tuyo no se toca
├─ .gitignore                  añade .factory/state/ y .engram/engram.db
├─ .opencode/
│  ├─ agents/                  po, orchestrator, dev, dev-pro, reviewer, integrator (+ dev-agy si lo eliges)    (kit)
│  ├─ commands/                /story, /feature, /status, /auditar, /reparto, /versus, /audit-agents-perform   (kit)
│  ├─ skills/ai-factory/       proceso y plantillas                                     (kit)
│  └─ skills/factory-versus/   comparar agentes e informe de rendimiento (solo con sus comandos)   (kit)
├─ .factory/
│  ├─ README.md, DRILL.md      documentación y simulacro                                (kit)
│  ├─ bin/                     main-only (guardia), clean-task, metricas (+ agy-dev)   (kit)
│  ├─ kit.json                 versión y opciones con las que se instaló                (kit)
│  ├─ profile.md               ramas, comandos, rutas de riesgo                         (tuyo)
│  ├─ reparto.md               complejidad → agente; se adapta con /reparto              (tuyo)
│  └─ state/                   estado local de la máquina (no va a git)                 (tuyo)
└─ .engram/config.json         nombre del proyecto en Engram                            (tuyo)
```

- **(kit)**: `--update` lo reemplaza.
- **(tuyo)**: el script no lo sobrescribe nunca. Si ya existe y es distinto, deja al lado la versión nueva como `<archivo>.factory` para que compares.

### Leer el resultado

| Símbolo | Significa |
|---|---|
| `+` | Creado |
| `~` | Actualizado |
| `=` | Ya estaba igual |
| `>` | Movido (agentes antiguos) |
| `!` | Revisa: ya existía un archivo distinto, hay agentes antiguos, o la carpeta no parece la raíz de un proyecto |

### Después de instalar

1. **`.factory/profile.md`**: rellena los `TODO` con los comandos reales de tu `package.json`.
2. **`AGENTS.md`**: escribe encima del bloque de la fábrica las reglas de tu proyecto. En un monorepo, añade un `AGENTS.md` por app o paquete con sus reglas. opencode los carga cuando un agente toca esa carpeta. Los agentes de la fábrica son genéricos: nada del proyecto va en ellos.
3. **Opcional, para el modo paralelo**: pon la guardia delante de los scripts pesados del `package.json` raíz:
   ```json
   "test:e2e": "node .factory/bin/main-only.mjs && playwright test",
   "test:all": "node .factory/bin/main-only.mjs && pnpm -r test"
   ```
   Escribe esos nombres en `.factory/profile.md`, en el apartado "Comprobaciones pesadas".
4. **Abre opencode** en la raíz del proyecto y pregúntale al orquestador `¿Qué subagentes puedes lanzar?`. Luego haz el simulacro de `.factory/DRILL.md`.
5. **Recomendado en GitHub**: ruleset para tu rama de producción y `develop` (Restrict deletions, Block force pushes, Require a pull request before merging, sin bypass).

---

## Actualizar un proyecto

Cuando cambies algo en el kit (un agente, la skill…), sube el número de `VERSION` y ejecuta:

```bash
node <ruta-del-kit>/install.mjs <ruta-del-proyecto> --update
```

Reutiliza tus respuestas guardadas en `.factory/kit.json`. Solo te pregunta lo que esa versión del kit añade y aún no tiene respuesta (por ejemplo, `dev-agy` al pasar a 0.5.x); con `--yes`, o pasando la opción en el comando, no pregunta nada. Para cambiar algo, añade la opción: `--update --model otro/modelo` o `--update --e2e cypress`. Con `--update` se regeneran los agentes, pero no tu `opencode.jsonc`: si cambias el despliegue o la base de datos, compara tu `opencode.jsonc` con el de `template/` o reinstala ese archivo a mano.

Proyecto donde copiaste la fábrica a mano (sin `kit.json`): ejecuta una vez la instalación normal, no `--update`. Lo que ya esté igual sale con `=`. Lo distinto queda como `.factory` para que lo revises.

---

## El kit por dentro

```
ai-factory-kit/
├─ README.md       este documento
├─ VERSION
├─ install.mjs     instalar / actualizar
└─ template/       lo que se copia al proyecto
   ├─ opencode/              agentes, comandos, skill
   ├─ factory/               README, DRILL, guardia, plantilla de profile y de state
   ├─ opencode.jsonc         plantilla con {{NAME}} y bloques de stack
   ├─ agents-block.md        bloque de la fábrica para AGENTS.md
   └─ gitignore.txt
```

Marcadores en las plantillas:
- `{{NAME}}`, `{{MODEL}}`, `{{BASE}}`, `{{PROD}}`, `{{INSTALL}}`, `{{RUN}}`, `{{TEST_TARGETED}}`, `{{E2E_CMD}}`, `{{MONOREPO}}`, `{{STACK_NOTES}}`: se sustituyen con tus respuestas.
- `>>> when:<etiqueta>` … `<<< when:<etiqueta>`: líneas que solo se conservan si la etiqueta está activa. Etiquetas: `fe:next`, `fe:react-router`, `be:hono`, `be:nest`, `be:express`, `db:d1`, `db:neon`, `orm:drizzle`, `orm:prisma`, `orm:none`, `deploy:cloudflare`, `deploy:vercel`, `deploy:railway`, `deploy:fly`, `deploy:docker`, `e2e:playwright`, `e2e:cypress`, `pm:pnpm`… Varias con `|` significan "cualquiera de ellas": `when:deploy:cloudflare|db:d1`.

Para añadir una opción nueva (por ejemplo, base de datos `supabase`): añádela a `CHOICES` en `install.mjs`, marca sus reglas en las plantillas con `when:db:supabase` y, si quieres que se detecte sola, añade su paquete en `detect()`.

Guarda el kit en su propio repositorio: es la fuente de la fábrica para todos tus proyectos.
