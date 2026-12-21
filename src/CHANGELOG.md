# Cambios

## 0.6.2
- **Servicios locales:** nueva sección "Servicios locales" en el perfil (Docker, bases de datos instaladas, emuladores…): comando que dice si cada uno está listo y qué lo necesita, y opcionalmente cómo arrancarlo y si el orquestador puede hacerlo (`_start`, `_agent_start`, `_wait`; por defecto no). La rellena `/auditar` (sección 7 del estándar). Nuevo `node .factory/bin/services.mjs` (comprueba; `--start <servicio>` solo si el perfil lo permite).
- **El orquestador comprueba los servicios** antes de lanzar, verificar y entregar. Si uno no responde, no bloquea la tarea: te avisa, el encargo dice `NO disponible` y qué no ejecutar, y la PR lo pone en "No probado". Si vuelve a responder antes de verificar, pide lo que faltó. Nunca pide a un agente que arranque nada.
- **Regla dura 10:** ningún agente arranca, para ni reinicia servicios o aplicaciones de la máquina (salvo el orquestador con `services.mjs --start`, si el perfil lo permite). Los scripts del proyecto que levantan contenedores de test sobre un servicio ya arrancado (`test:db:up`) sí. Bloqueado también por permisos: devs e integrador (Docker Desktop, `Start-Process`, `systemctl`, `net start`…) y agy (`docker`, `podman`, `Start-Process`, `systemctl`…; `--update` lo añade a su configuración global).
- **Informe y encargo:** líneas `Servicios locales` (encargo) y `Sin ejecutar por servicios` (informe del dev, de agy y del integrador).
- **Puente de agy:** si agy fue denegado y no respondió, `FALLO` aunque diga `status: SUCCESS`; muestra lo denegado completo y, si fue un comando, le pregunta en la misma conversación cuál era (`Comando denegado (según agy)`) con el arreglo según sea legítimo o prohibido. Los PID de rondas antiguas ya no bloquean `run`, `wait` ni `estado` (una ronda con respuesta o pasada de tiempo está terminada).

## 0.6.1
- **agy puede ejecutar los scripts del contrato:** la lista `allow` de agy se genera según el gestor de paquetes (antes, fija a pnpm) e incluye `lint`, `typecheck`, `test:all`, `test:e2e` (si hay e2e) y `db:generate` / `db:migrate:local` (si hay base de datos u ORM). `db:migrate`, `db:push` y `db:seed*` siguen denegados. En proyectos ya instalados, `--update` los añade a la configuración global de agy.
- **`/auditar` revisa también agy:** nuevo `node .factory/bin/agy-dev.mjs permisos` (solo lee), que compara la configuración global de agy con el proyecto: confianza y escritura en la carpeta y en la de worktrees, cada comando del perfil (y `db:generate`) permitido, y que ninguna regla de `allow` deje pasar lo prohibido (`db:migrate`, `db:push`, `db:seed`, `dev`, push, PRs, despliegues, `printenv`). `/auditar` lo ejecuta y lo incluye como hallazgos, con la propuesta de alias del contrato en vez de reglas sueltas; la configuración global queda como pendiente del dueño. Nueva sección 6 en `estandar-proyecto.md` y fila 30j en el simulacro.
- **Aviso antes de cada ronda de agy** si algún comando del perfil no le está permitido (antes solo avisaba de las carpetas).

## 0.6.0
- **README.md en la raíz:** documentación completa (flujo, agentes, comandos, instalación, conceptos, agy, actualización, otra PC, problemas frecuentes, el kit por dentro). Sustituye al README de `src/`.
- **Paquete:** el kit es ahora un paquete con `package.json` en la raíz (la versión vive ahí; ya no hay `VERSION`) y todo el contenido en `src/`. Comando `ai-factory-kit` (`pnpm link --global` una vez en la carpeta del kit) o `pnpm factory <ruta>` desde la carpeta del kit; ya no hace falta `node <ruta-del-kit>/install.mjs`. Las rutas relativas se toman desde donde lanzas el comando.
- **`--agy si` activa los tres agentes con agy** con sus modelos por defecto. Al actualizar desde antes de 0.6.0, si `dev-agy` tenía el antiguo modelo por defecto (`gemini-pro-orchestrator-neon`), ese pasa a `dev-agy-pro` y `dev-agy` toma `gemini-helium-high`.
- **Varios agentes con agy:** `dev-agy` y `dev-agy-pro` (modelo más potente), cada uno con su modelo de agy en su archivo (`Tu modelo de agy:`). El instalador los genera desde la misma plantilla (`--agy-model`, `--agy-pro-model <m|no>`); en `--update` pregunta los modelos nuevos que falten. `reparto.md` puede asignarlos; `/feature --agy` y `--agy-pro` los fuerzan.
- **`reviewer-agy` (nuevo):** segundo revisor ciego con agy, de otra familia de modelos (`--agy-reviewer-model <m|no>`). En `risk:critical`, la revisión `-a` es de `reviewer` y la `-b` de `reviewer-agy`. agy revisa en solo lectura (`references/agy-revision.md`); el script compara commit y archivos antes y después y, si agy tocó algo, la revisión no cuenta (`CAMBIOS DEL REVISOR`). Un revisor no puede crear PRs.
- **`agy-dev.mjs`:** `--modelo` (lo fija cada puente) y `--rol revisor`. `clean-task` limpia también los archivos del revisor con agy (`rev-<tarea>`).
- **Instalador:** bloques condicionales dentro de una línea (`<!-- >>> when:x -->…<!-- <<< when:x -->`). El modelo de agy ya no está en el perfil (queda `agy_timeout`).
- **agy en worktrees:** agy solo trabaja en carpetas de confianza (`trustedWorkspaces`) y cada worktree es una carpeta nueva. El instalador (install y `--update`) fusiona ahora en la configuración global de agy la confianza en `<proyecto>` y `<proyecto>.worktrees` y las reglas deny/allow de la fábrica: solo añade, con copia `settings.json.ai-factory.bak`; `--sin-config-agy` para no tocarla. `agy-dev.mjs` avisa si la carpeta de la tarea no es de confianza.
- **dev-agy y los permisos de archivos de agy:** en modo sin interfaz agy deniega solo lo que no está en `permissions.allow`, también leer el encargo (sobre todo en worktrees). `.factory/agy-permisos.json` trae ahora `write_file(...)` con las rutas reales del proyecto y de su carpeta de worktrees (las rellena el instalador; `write_file` incluye leer), y las reglas de secretos con la sintaxis de la documentación (`read_file(.env)`, `read_file(.dev.vars)`…).
- **`agy-dev.mjs`:** antes de lanzar avisa si el `settings.json` de agy no cubre la carpeta de la tarea; al terminar muestra las acciones denegadas y la línea exacta que hay que añadir. Una ronda en la que agy fue denegado y no respondió nada cuenta como fallo, no como terminada.

## 0.5.4
- **"Quién ejecuta qué":** tabla en la skill `ai-factory` (la cargan todos) y una sección "Qué ejecutas y qué no" en cada agente. El integrador puede verificar en el sitio en modo directo (ya en la rama, con cambios del dueño listados en el informe).
- **Comprobaciones pesadas, de quien toca:** el orquestador no ejecuta tests ni scripts (no tiene permiso y lo intentaba). Si faltan, continúa la sesión del dev o, con `dev-agy` (cuyo puente no ejecuta nada), lanza `integrator` en modo verificar.

## 0.5.3
- **`.factory/reparto.md` (nuevo, del proyecto):** señales de complejidad con su peso, niveles (baja/media/alta) y qué agente toca en cada uno, más reglas fijas. Lo crea la instalación y también el `--update` si falta; nunca se pisa. Lo leen el PO y el orquestador. Lo motivos de cada cambio van junto a su regla.
- **`/reparto`:** el orquestador lo adapta al proyecto con `explore` (rutas reales de esquema, contratos y áreas; quita lo que no aplica) y, si hay métricas, propone cambios. Con tu OK lo edita y crea las etiquetas `complejidad:*`.
- **Complejidad en el issue:** el PO añade `**Complejidad:**` y la etiqueta `complejidad:<nivel>`. El orquestador lo recalcula al planificar, corrige la etiqueta si hace falta, elige el agente con `reparto.md` y dice por qué. `dev-agy` nunca se elige solo. `--dev`/`--pro`/`--agy` lo fuerzan.
- **Métricas en la PR, de quien la crea:** el orquestador anota el modelo exacto al lanzar y pasa el bloque de métricas en "Crea la PR"; el dev lo publica con `gh pr comment` (nuevo permiso) y el script de `dev-agy` lo publica sumando los tokens de agy. `una-pr` y `sin-pr`: el orquestador. `clean-task` ya no participa.
- **`factory-versus` (skill aparte):** `/versus` (antes `/comparar`) y `/audit-agents-perform` (antes `/audit-perform`) la cargan; fuera de ellos no se usa y no ocupa contexto. El informe compara dentro del mismo nivel de complejidad, saca el CI y la complejidad de GitHub y propone cambios para `reparto.md`.
- **Severidades:** las métricas usan las de las revisiones (`bloqueante`, `alto`, `medio`, `bajo`).
- Quitada la sección `## Reparto de agentes` de la plantilla del perfil (ahora es `reparto.md`).
- **Orquestador y la terminal:** un comando por llamada y `read`/`glob`/`grep` para leer archivos. Evita denegaciones como `git ls-files …; echo "---"; ls …; cat .gitignore` (opencode comprueba cada parte y `echo`, `ls` y `cat` no están permitidos).

## 0.5.2
- **Métricas de agentes:** al lanzar cada subagente, el orquestador anota su modelo exacto (en `sesiones.md` y el encargo); al cerrar cada tarea deja en la PR (o en el issue si es `sin-pr`) un comentario `ai-factory:metricas` con agente, modelo, revisor, tipo, áreas, riesgo, rondas, APTO a la primera, hallazgos, BLOCKED, CI, duración y tokens. Queda en GitHub: llega a cualquier PC y no depende del modelo que tenga hoy el agente.
- **`/audit-perform`:** `.factory/bin/metricas.mjs informe` cuenta esos comentarios más las señales tardías (revert de la PR, bugs que la citan en 30 días) y saca tablas por agente·modelo, por tipo, por riesgo, por revisor y por comparación, avisando cuando hay pocos datos. El orquestador las interpreta y propone un `## Reparto de agentes` para el perfil, que sigue si existe.
- **`/comparar`:** la misma tarea (issue real o sintética que inventa el orquestador) a varios agentes en worktrees, revisión ciega de cada uno y comparación A/B anónima; resultados en el issue "Comparaciones de agentes" (`factory:comparacion`). Solo el ganador de un issue real se entrega.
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
