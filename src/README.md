# AI Factory kit

Instala una fábrica de agentes para opencode V2 dentro de cualquier proyecto: un PO, un orquestador, devs (directo o en paralelo con worktrees), un revisor, un integrador, políticas de seguridad y memoria con Engram.

Un solo script, `install.mjs`, igual para Windows, Linux y macOS. Solo copia archivos al proyecto: no ejecuta git, no hace commits ni cambia de rama. El commit lo haces tú cuando quieras.

---

## Requisitos (una vez por PC)

- **Node** (el mismo que usa tu proyecto).
- **opencode V2**.
- **GitHub CLI** (`gh`) autenticado. Lo usan el orquestador y el PO para issues y PRs.
- **Engram**: el binario `engram` en el PATH. Comprueba en una terminal nueva que `engram version` responde.

---

## Instalar en un proyecto

Desde cualquier terminal (PowerShell, CMD, Git Bash o Linux). Las rutas son las tuyas:

```bash
node <ruta-del-kit>/install.mjs <ruta-del-proyecto> --stack cloudflare --model opencode-go/deepseek-v4.1-flash#high --move-legacy
```

Ejemplo en Windows (PowerShell):

```powershell
node C:\tools\ai-factory-kit\install.mjs C:\proyectos\mi-proyecto --stack cloudflare --model opencode-go/deepseek-v4.1-flash#high --move-legacy
```

Si una ruta tiene espacios, ponla entre comillas: `"C:\Mis proyectos\mi-proyecto"`.

### Opciones

| Opción | Para qué | Si no la pones |
|---|---|---|
| `--stack cloudflare` | Añade las reglas de Cloudflare: prohíbe a los agentes `wrangler deploy`, `--remote`, `wrangler secret`, leer `.dev.vars`; y a los devs, `wrangler dev` y `d1 migrations apply` / `d1 execute` a mano | Solo reglas genéricas (git, secretos `.env`, merges) |
| `--model X` | Pone ese modelo en los 6 agentes | Los agentes usan el modelo por defecto de opencode |
| `--name X` | Nombre del proyecto para Engram y para la carpeta de worktrees | El nombre de la carpeta del proyecto |
| `--base X` | Rama a la que van las PRs | `develop` |
| `--prod X` | Rama que despliega a producción | `main` |
| `--move-legacy` | Mueve agentes antiguos de `.opencode/agent/` y `.opencode/agents/` a `.opencode/_legacy-agents/`, donde opencode no los carga | No mueve nada; te avisa si los hay |
| `--update` | Actualiza una fábrica ya instalada | — |

### Qué deja en el proyecto

```
<proyecto>/
├─ opencode.jsonc              agente por defecto, worktrees, Engram, políticas        (tuyo)
├─ AGENTS.md                   añade al final el bloque de la fábrica; lo tuyo no se toca
├─ .gitignore                  añade .factory/state/ y .engram/engram.db
├─ .opencode/
│  ├─ agents/                  po, orchestrator, dev, dev-pro, reviewer, integrator    (kit)
│  ├─ commands/                /story, /feature, /status, /integrate                   (kit)
│  └─ skills/ai-factory/       proceso y plantillas                                     (kit)
├─ .factory/
│  ├─ README.md, DRILL.md      documentación y simulacro                                (kit)
│  ├─ bin/main-only.mjs        guardia para scripts pesados                             (kit)
│  ├─ kit.json                 versión y opciones con las que se instaló                (kit)
│  ├─ profile.md               ramas, comandos, rutas de riesgo                         (tuyo)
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

Repite las opciones guardadas en `.factory/kit.json`. Para cambiar el modelo: `--update --model otro/modelo`.

Proyecto donde copiaste la fábrica a mano (sin `kit.json`): ejecuta una vez la instalación normal, no `--update`, con tus opciones. Lo que ya esté igual sale con `=`. Lo distinto queda como `.factory` para que lo revises.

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
- `{{NAME}}`, `{{MODEL}}`, `{{BASE}}`, `{{PROD}}`: se sustituyen por las opciones.
- `>>> stack:<nombre>` … `<<< stack:<nombre>`: líneas que solo se conservan con `--stack <nombre>`.

Para añadir otro stack (p. ej. `aws`), marca sus bloques en las plantillas con `stack:aws` y añade `"aws"` a la lista `STACKS` de `install.mjs`.

Guarda el kit en su propio repositorio: es la fuente de la fábrica para todos tus proyectos.
