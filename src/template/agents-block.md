<!-- ai-factory:start -->
## AI Factory

Este repositorio trabaja con la AI Factory (agentes `po`, `orchestrator`, `dev`, `dev-pro`, `reviewer`, `integrator`; skill `ai-factory`).

- Cómo funciona y cómo instalarla en otra PC: `.factory/README.md`.
- Comandos, ramas, rutas de riesgo y recursos compartidos: `.factory/profile.md`. No inventes comandos que no estén ahí o en `package.json`.
- Los agentes (`.opencode/agents/`) son genéricos: las reglas del proyecto van en este archivo y en los `AGENTS.md` de cada carpeta.
- Todos los agentes trabajan desde la raíz del repo (o de su worktree) y pueden tocar cualquier app o paquete que pida su tarea.
- Lo pesado (suite completa, migraciones aplicadas, e2e) solo con los scripts del perfil, que fallan dentro de un worktree.
- Nadie hace merge salvo el dueño. Nadie empuja a ramas protegidas. Nadie lee secretos (`.env*`, `.dev.vars*`, claves).

### Memoria (Engram)
- Al empezar una tarea: `mem_context` y `mem_search` por el área. Al terminar: guarda solo lo duradero y verificado (decisiones con su porqué, causas raíz, gotchas, convenciones no escritas).
- Busca antes de guardar y actualiza el mismo tema (`topic_key` `<área>/<tema>`) en vez de duplicar.
- Nunca: progreso de tareas, lo que ya está en código/git/issues/PLAN/AGENTS, suposiciones, secretos ni datos reales.
- El `reviewer` no usa la memoria. Detalle completo: `.opencode/skills/ai-factory/references/memoria-engram.md`.
<!-- ai-factory:end -->
