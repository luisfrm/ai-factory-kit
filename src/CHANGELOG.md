# Cambios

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
