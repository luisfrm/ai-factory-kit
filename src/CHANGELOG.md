# Cambios

## 0.5.2
- **dev-agy sin ventanas:** en Windows, agy se lanza con `Start-Process` en una consola oculta propia; los comandos que agy ejecuta la heredan y ya no abren una ventana de PowerShell cada pocos segundos. En Linux y macOS se lanza como proceso independiente (no hay ventanas); el script elige solo según el sistema.
- **dev-agy y cambios del dueño:** al crear la PR solo bloquean los cambios sin commitear que aparecieron después de que agy empezara (los que ya había son del dueño y se ignoran). Si el dueño confirma que otros también son suyos: `--aceptar <archivos>`.
- **Commits solo de la tarea:** devs y agy añaden solo sus archivos (`git add <archivo>`), nunca `git add -A`/`.`, para no meter en la PR cambios del dueño en modo directo.
- **`/auditar`:** el orquestador revisa el proyecto contra el estándar de la fábrica (contrato de scripts, AGENTS.md, `opencode.jsonc`, perfil, repo) con `explore`, guarda el informe en `.factory/state/auditoria.md` y te propone ajustes concretos (bloqueante, recomendado, opcional). Solo aplica los que elijas, con un `dev` y una PR normal.
- **`references/estandar-proyecto.md`:** el estándar: contrato de scripts (`test:all`, `test:e2e`, `db:migrate:local` con guardia; `db:migrate`, `db:push`, `db:seed*` bloqueados para agentes), políticas, reglas de AGENTS.md, perfil y repo.
- **Rama base = main/master:** los devs y `dev-agy` ya pueden abrir PRs contra la rama base del proyecto aunque se llame `main` o `master` (antes se bloqueaban siempre). Se siguen bloqueando las demás ramas protegidas. Los bloqueos de los devs los genera el instalador a partir de la rama base y la de producción.
- **Instalador:** detecta las ramas leyendo `.git` (sin ejecutar git): producción = la rama por defecto de `origin` (o `main`/`master`), base = `develop` si existe o, si no, la de producción. Si `kit.json` o tus respuestas nombran una rama que no existe en el repo, avisa con la opción exacta para corregirlo.

## 0.5.1
- **`--update` pregunta solo lo nuevo:** si la versión del kit trae preguntas que tu `.factory/kit.json` aún no tiene respondidas (como `dev-agy`), te las hace y el resto lo mantiene. Con `--yes` o pasando la opción en el comando, no pregunta.

## 0.5.0
- **`dev-agy` (opcional):** dev externo con Antigravity CLI para tareas pesadas, solo si el dueño lo pide (`/feature --agy`). Es un subagente puente: `.factory/bin/agy-dev.mjs` lanza `agy -p` como proceso aparte en la carpeta de la tarea y espera a que termine en una sola llamada (si la espera se corta, `wait` recoge el resultado sin relanzar), continúa la misma conversación en cada ronda y hace push + PR con comprobaciones (nada de ramas protegidas, PRs contra producción, `--force` ni cambios sin commitear).
- **Instalador:** pregunta nueva `¿Añadir dev-agy?` (`--agy si|no`, `--agy-model`). Si se desactiva en un `--update`, se quitan sus archivos.
- **`agy-permisos.json`:** permisos recomendados para agy (no obedece los de opencode).
- **`clean-task.mjs`:** limpia también `.factory/state/agy/` de la tarea.
- **`clean-task.mjs`:** carpetas de worktree a medias ya no bloquean la limpieza; nuevo `--orphans` (con OK del dueño).

## 0.4.1
- **Clon nuevo:** si no existe `.factory/state/`, el orquestador crea la carpeta y sus archivos vacíos en vez de fallar.
- **Limpieza local:** cuando la PR de una tarea está mergeada, el orquestador guarda en Engram lo que sirva y ejecuta `.factory/bin/clean-task.mjs <tarea>`: borra su worktree, sus archivos de `.factory/state/` y sus filas. `--list` muestra lo que sobra; `--story <slug>` lo usa el PO para borrar borradores ya convertidos en issue.
- **Clave de tarea:** número de issue o, si no hay issue, un slug. Nombra rama, worktree y archivos.
- **`sesiones.md`:** solo tareas vivas, una fila por sesión que se actualiza.
- **Sin `decisions.jsonl`:** las decisiones van al comentario del issue y a Engram.
- **Worktrees:** siempre fuera del proyecto (`dir_worktrees`); nunca dentro.


## 0.4.0
Desde 0.3.0:
- **Entrega:** el dev crea su propia PR cuando el orquestador se lo dice (tras la revisión y la verificación) y vigila el CI; arregla sus propios fallos (máx. 2 intentos). Cada PR incluye "Cómo revertir".
- **Instalador:** dos preguntas nuevas (`--entrega por-tarea|una-pr|sin-pr`, `--confirmar si|no`) que quedan en `.factory/profile.md`.
- **Orquestador:** ante un comentario o una duda no actúa: propone opciones y pregunta "¿Lo hago?". Solo registra decisiones explícitas del dueño.
- **Orquestador:** lee poco y concreto; cualquier investigación del código va a `explore`, y pasa el mapa de archivos al dev en el encargo.
- **Devs:** buscan con `glob`/`grep` partiendo del mapa del encargo; si no basta, piden `explore` al orquestador (un subagente no puede lanzar otro).
- **PO:** puede lanzar `explore` cuando hablas con él directamente.
- **Revisión:** desempate con la sesión del otro revisor; si sigue sin resolverse, te pregunta.
