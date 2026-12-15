# Instalar la AI Factory en tu proyecto (copiar y pegar)

Hay dos carpetas:
- `copiar-al-proyecto/`: su contenido se pega tal cual en la raíz de tu proyecto.
- `pegar-a-mano/`: tres trozos de texto que añades a archivos que ya tienes.

Sin scripts y sin git: solo copias archivos. El commit lo haces tú cuando quieras, en la rama que quieras.

---

## Paso 1. Saca los agentes antiguos

En tu proyecto, abre la carpeta `.opencode`.
- Si hay una carpeta `agent` (singular), muévela fuera del proyecto (por ejemplo, al Escritorio) o bórrala.
- Si hay una carpeta `agents` con tus agentes antiguos (`api-dev.md`, `tech-lead.md`…), mueve esos archivos fuera del proyecto o bórralos.

Si se quedan ahí, opencode los sigue cargando junto a los nuevos.

## Paso 2. Copia la fábrica

1. Abre la carpeta `copiar-al-proyecto`.
2. Selecciona todo con `Ctrl+A`. Son tres carpetas que empiezan por punto (`.engram`, `.factory`, `.opencode`) y el archivo `opencode.jsonc`.
3. Copia con `Ctrl+C`.
4. Abre la carpeta raíz de tu proyecto (la que tiene `package.json`) y pega con `Ctrl+V`.

Si Windows pregunta si quieres reemplazar `opencode.jsonc`, es que ya tenías uno: elige "Omitir" y avísame para fusionarlos. No debería preguntar nada más.

## Paso 3. Pega los tres trozos de texto

Están en `pegar-a-mano/`:

| Archivo | Dónde va |
|---|---|
| `1-pegar-al-final-de-AGENTS.md` | Copia todo su contenido y pégalo al final del `AGENTS.md` de la raíz de tu proyecto |
| `2-pegar-al-final-de-gitignore.txt` | Copia sus 3 líneas y pégalas al final del `.gitignore` de la raíz de tu proyecto |
| `3-scripts-para-package-json.md` | Sigue lo que dice: 3 líneas dentro de `"scripts"` del `package.json` de la raíz |

## Paso 4. Ajusta dos archivos en tu proyecto

**`opencode.jsonc`** (raíz del proyecto), bloque `"agents"`:
- Quita las `//` de las líneas `"model"` y pon tus modelos, en formato `proveedor/modelo`.
- Barato para `dev` e `integrator`; fuerte para `po`, `orchestrator`, `reviewer` y `dev-pro`.

**`.factory/profile.md`**:
- Cambia cada `VERIFICAR` y `CREAR` por el dato real.
- `rama_base` es la rama a la que irán las PRs. Viene como `develop`; si aún no tienes esa rama, créala tú o pon aquí tu rama principal.
- `rama_prod` es la rama que despliega a producción (`main` o `master`).

## Paso 5. Instala lo necesario en tu PC (si no lo tienes)

- Git, Node, pnpm, opencode V2.
- GitHub CLI: `winget install GitHub.cli` en PowerShell y después `gh auth login`.
- Engram: descarga `engram.exe` de las Releases de github.com/Gentleman-Programming/engram y ponlo en una carpeta que esté en el PATH. Ya está configurado en `opencode.jsonc`; no hace falta `engram setup`.

## Paso 6. Comprueba

1. Abre una terminal en la raíz de tu proyecto y ejecuta `opencode`.
2. Pulsa `Ctrl+X` y luego `A`. Deben aparecer: `orchestrator`, `po`, `dev`, `dev-pro`, `reviewer`, `integrator`.
3. Primera orden al orquestador: "crea en GitHub las etiquetas de la fábrica". La lista está en `.opencode/skills/ai-factory/references/tracker-github.md`.
4. Haz el simulacro de `.factory/DRILL.md`.

## Recomendado en GitHub (una vez)

Settings → Rules → Rulesets → New branch ruleset (Active, sin bypass), para tu rama de producción y para `develop`. Marca: Restrict deletions, Block force pushes, Require a pull request before merging (0 aprobaciones). Así nadie, tampoco un agente, puede subir directamente a esas ramas.

---

Para usarla en otro proyecto, o en otra PC, lee `.factory/README.md` (ya estará dentro de tu proyecto).
