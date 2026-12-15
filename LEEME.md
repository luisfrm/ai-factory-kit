# AI Factory 1.2.0 — paquete completo

Tres carpetas:

| Carpeta | Qué hacer con ella |
|---|---|
| `copiar-al-proyecto/` | Copia su contenido en la raíz de tu proyecto (donde está `package.json`) y elige **Reemplazar** |
| `solo-en-proyecto-nuevo/` | **No la copies** en tucatalogo: ya tienes esos archivos y los has rellenado. Úsala solo al instalar la fábrica en un proyecto nuevo |
| `pegar-a-mano/` | Solo para un proyecto nuevo. En tucatalogo ya lo hiciste |

## Actualizar tucatalogo (lo que vas a hacer ahora)

### 1. Antes de copiar, guarda tus cambios de estos dos archivos
`copiar-al-proyecto/` los reemplaza:
- **`opencode.jsonc`**: si cambiaste el bloque `"mcp"` (por ejemplo, con la ruta completa a `engram.exe`), copia tu línea de `"engram"` a un bloc de notas.
- **`AGENTS.md`** (raíz): si le hiciste cambios a mano después de recibirlo, guarda una copia.

### 2. Copia
Abre `copiar-al-proyecto`, selecciona todo (`Ctrl+A`), copia, pega en la raíz de tu proyecto y elige **Reemplazar los archivos en el destino**.

### 3. Restaura lo tuyo
- Si tenías una línea propia de `"engram"`, vuelve a ponerla en `opencode.jsonc`.
- Si tenías cambios propios en `AGENTS.md`, vuelve a añadirlos.

### 4. Comprueba
Cierra opencode del todo y ábrelo otra vez en la raíz del proyecto. Pregúntale al orquestador:
1. `¿Qué subagentes puedes lanzar?` → `dev`, `dev-pro`, `reviewer`, `integrator`, `po`, `explore`.
2. `Lee .factory/VERSION` → `1.2.0`.

## Qué incluye

- `.opencode/agents/`: los 6 agentes con `model:` y sus permisos (dev y dev-pro con los bloqueos de Cloudflare). Engram explicado por rol.
- `.opencode/commands/`: `/story`, `/feature`, `/status`, `/integrate`.
- `.opencode/skills/ai-factory/`: proceso y plantillas, con `memoria-engram.md` nuevo.
- `opencode.jsonc`: agente por defecto, worktrees, Engram, políticas. Sin bloque `"agents"`.
- `AGENTS.md` raíz con el apartado de memoria, y los `AGENTS.md` de `apps/` y `packages/`.
- `.factory/`: README, simulacro, guardia y versión.

## Instalar en un proyecto nuevo

1. Saca de `.opencode` los agentes antiguos que tenga ese proyecto.
2. Copia `copiar-al-proyecto/`, pero **no** su `AGENTS.md` raíz ni las carpetas `apps/` y `packages/`: son de tucatalogo. Copia solo el bloque `<!-- ai-factory:start -->` … `<!-- ai-factory:end -->` del `AGENTS.md` al final del `AGENTS.md` del proyecto nuevo.
3. Copia `solo-en-proyecto-nuevo/` (`.factory/profile.md` y `.factory/state/`) y rellena `profile.md` con los datos de ese proyecto.
4. En `opencode.jsonc`: cambia `worktree.directory` y, si no es Cloudflare, quita el bloque de Cloudflare de `policies`. En `.engram/config.json`, cambia `project_name`.
5. Haz lo de `pegar-a-mano/`: las líneas del `.gitignore` y los scripts del `package.json`.
6. En dev.md y dev-pro.md, quita los 5 bloqueos de Cloudflare si el proyecto no usa Cloudflare.
